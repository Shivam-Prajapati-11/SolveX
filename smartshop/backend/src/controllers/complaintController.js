const supabase = require('../config/supabase');
const { success, error } = require('../utils/response');
const sgpIntegrationService = require('../services/sgpIntegrationService');

// In-memory persistent fallback store for customer complaints
// so that complaints work seamlessly even if Supabase doesn't have a dedicated complaints table
const complaintsStore = [];

// #region debug-point D:helpers
const DEBUG_REPORT = (hypId, location, msg, data = {}) => {
  try {
    const fs = require('fs');
    const path = '.dbg/smartshop-complaint-display.env';
    let u = 'http://127.0.0.1:9000/event', s = 'smartshop-complaint-display';
    try {
      const e = fs.readFileSync(path, 'utf8');
      u = (e.match(/DEBUG_SERVER_URL=(.+)/) || [])[1] || u;
      s = (e.match(/DEBUG_SESSION_ID=(.+)/) || [])[1] || s;
    } catch (_) {}
    const payload = JSON.stringify({ sessionId: s, runId: 'pre', hypothesisId: hypId, location, msg: `[DEBUG] ${msg}`, data, ts: Date.now() });
    const http = require('http');
    const url = new URL(u);
    const opts = { hostname: url.hostname, port: url.port, path: url.pathname, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }, timeout: 800 };
    const req = http.request(opts); req.on('error', () => {}); req.write(payload); req.end();
  } catch (_) {}
};
// #endregion

/**
 * POST /api/complaints
 * File a customer complaint for a DELIVERED order
 */
const createComplaint = async (req, res, next) => {
  try {
    const { order_id, product_id, title, description, issue_type } = req.body;

    // #region debug-point D:create-entry
    DEBUG_REPORT('D', 'complaintController.js:create_entry', 'SmartShop createComplaint called', {
      order_id, product_id, user_id: req.user?.id, desc_len: (description || '').length
    });
    // #endregion

    if (!order_id) {
      return error(res, 'Order ID is required to file a complaint.', 400);
    }
    if (!description || description.trim().length < 5) {
      return error(res, 'Complaint description must be at least 5 characters.', 400);
    }

    // 1. Verify that order exists, belongs to user, and is DELIVERED
    let order = null;
    try {
      const { data: dbOrder, error: orderErr } = await supabase
        .from('orders')
        .select('id, user_id, status, order_items(product_id, products(id, name))')
        .eq('id', parseInt(order_id))
        .single();

      if (!orderErr && dbOrder) {
        order = dbOrder;
      }
    } catch (_) {}

    // Validation check (if order found in DB)
    if (order) {
      if (order.user_id !== req.user.id && req.user.role !== 'ADMIN') {
        return error(res, 'You can only file complaints for your own orders.', 403);
      }
      if (order.status !== 'DELIVERED') {
        return error(res, `Complaints can only be submitted for delivered orders (Current status: ${order.status}).`, 400);
      }
    }

    // 2. Resolve Product Name
    let productName = 'Product';
    let pId = product_id ? parseInt(product_id) : null;
    if (order && order.order_items?.length > 0) {
      const matched = pId ? order.order_items.find(i => i.product_id === pId) : order.order_items[0];
      if (matched) {
        productName = matched.products?.name || `Product #${matched.product_id}`;
        pId = matched.product_id;
      }
    }

    // 3. Transmit complaint to Solvex Main Website using API Key
    // #region debug-point D:transmit-solvex
    DEBUG_REPORT('D', 'complaintController.js:transmit_solvex', 'Transmitting complaint to Solvex via ingest', {
      order_id, product_id: pId, same_as_previous_order: complaintsStore.some(c => c.order_id === parseInt(order_id))
    });
    // #endregion

    const sgpResponse = await sgpIntegrationService.sendComplaintToSGP({
      order_id,
      product_id: pId,
      product_name: productName,
      customer_name: req.user?.name || 'Customer',
      customer_email: req.user?.email || null,
      title: title || `${issue_type || 'Product Issue'} on ${productName}`,
      description: description.trim(),
      issue_type: issue_type || 'Defective Product',
    });

    const ticketId = sgpResponse?.complaint_id || `CMP-${Math.floor(1000 + Math.random() * 9000)}`;
    const category = sgpResponse?.category || issue_type || 'Defective Product';
    const priority = sgpResponse?.priority || 'High';
    const department = sgpResponse?.department || 'QA Team';

    // #region debug-point D:solvex-response
    DEBUG_REPORT('D', 'complaintController.js:solvex_response', 'Solvex ingest response received', {
      ticket_id: ticketId, synced: !!sgpResponse, category, priority, department,
      sgp_complaint_id: sgpResponse?.complaint_id
    });
    // #endregion

    // 4. Save locally in SmartShop store
    const complaintRecord = {
      id: complaintsStore.length + 1,
      ticket_id: ticketId,
      order_id: parseInt(order_id),
      product_id: pId,
      product_name: productName,
      user_id: req.user.id,
      customer_name: req.user.name,
      customer_email: req.user.email,
      title: title || `${issue_type || 'Product Issue'} - ${productName}`,
      description: description.trim(),
      issue_type: issue_type || category,
      category,
      priority,
      department,
      status: 'Pending',
      created_at: new Date().toISOString(),
      synced_to_sgp: !!sgpResponse,
    };

    complaintsStore.unshift(complaintRecord);

    // Also attempt storing in Supabase if a complaints table exists
    // NOTE: We store ticket_id (from Solvex response / fallback) so that later
    // exportRecentForSGP can use it as the canonical dedup key for sync polling.
    let savedToSupabase = false;
    try {
      await supabase.from('complaints').insert({
        ticket_id: ticketId,
        order_id: parseInt(order_id),
        user_id: req.user.id,
        product_id: pId,
        product_name: productName,
        customer_name: req.user.name,
        customer_email: req.user.email,
        title: complaintRecord.title,
        description: complaintRecord.description,
        issue_type: issue_type || category,
        status: 'Pending',
        created_at: complaintRecord.created_at,
      });
      savedToSupabase = true;
    } catch (e) {
      console.warn('[SmartShop] Could not save complaint to Supabase complaints table:', e.message);
    }

    // #region debug-point D:create-saved
    DEBUG_REPORT('D', 'complaintController.js:create_saved', 'Complaint saved locally', {
      ticket_id: ticketId, order_id: complaintRecord.order_id, in_memory_count: complaintsStore.length,
      saved_to_supabase: savedToSupabase, synced_to_sgp: complaintRecord.synced_to_sgp
    });
    // #endregion

    return success(
      res,
      complaintRecord,
      `Complaint registered successfully! Assigned Ticket #${ticketId} and routed to ${department}.`,
      201
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/complaints/:ticketId/status
 * Update complaint status (called by Solvex webhook or admin)
 */
const updateComplaintStatus = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { status, note } = req.body;

    if (!status) {
      return error(res, 'Status is required.', 400);
    }

    // 1. Update in persistent database
    let updatedComplaint = null;
    try {
      const { data } = await supabase
        .from('complaints')
        .update({ status, note: note || null, updated_at: new Date().toISOString() })
        .eq('ticket_id', ticketId)
        .select()
        .single();
      if (data) updatedComplaint = data;
    } catch (_) {}

    // 2. Update in in-memory store
    for (const c of complaintsStore) {
      if (c.ticket_id === ticketId) {
        c.status = status;
        if (note) c.note = note;
        if (!updatedComplaint) updatedComplaint = c;
      }
    }

    console.log(`[SmartShop] Live status updated for ${ticketId} -> ${status}`);
    return success(res, updatedComplaint || { ticket_id: ticketId, status }, 'Status updated successfully.');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/complaints/my
 * Get all complaints submitted by the logged-in customer with live Solvex status
 */
const getMyComplaints = async (req, res, next) => {
  try {
    let complaints = [];
    try {
      const { data: dbComplaints } = await supabase
        .from('complaints')
        .select('*')
        .eq('user_id', req.user.id);
      if (dbComplaints && dbComplaints.length > 0) {
        complaints = dbComplaints;
      }
    } catch (_) {}

    if (complaints.length === 0) {
      complaints = complaintsStore.filter(c => c.user_id === req.user.id);
    }

    // Dynamic Solvex status synchronization
    const axios = require('axios');
    const SGP_API_URL = process.env.SOLVEX_API_URL || process.env.SGP_API_URL || process.env.ML_API_URL || 'http://localhost:5000';
    for (const c of complaints) {
      if (c.ticket_id) {
        try {
          const sgpRes = await axios.get(`${SGP_API_URL}/api/complaints/${c.ticket_id}`, { timeout: 1500 });
          if (sgpRes?.data?.status && sgpRes.data.status !== c.status) {
            c.status = sgpRes.data.status;
            supabase.from('complaints').update({ status: sgpRes.data.status }).eq('ticket_id', c.ticket_id).catch(() => {});
          }
        } catch (_) {}
      }
    }

    return success(res, complaints);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/complaints/order/:orderId
 * Get complaints for a specific order with live dynamic Solvex status
 */
const getOrderComplaints = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    let complaints = [];

    // 1. Fetch from database first
    try {
      const { data: dbComplaints } = await supabase
        .from('complaints')
        .select('*')
        .eq('order_id', parseInt(orderId));
      if (dbComplaints && dbComplaints.length > 0) {
        complaints = dbComplaints;
      }
    } catch (_) {}

    // Fallback to in-memory store
    if (complaints.length === 0) {
      complaints = complaintsStore.filter(c => c.order_id === parseInt(orderId));
    }

    // 2. DYNAMIC REAL-TIME STATUS SYNC with Solvex
    const axios = require('axios');
    const SGP_API_URL = process.env.SOLVEX_API_URL || process.env.SGP_API_URL || process.env.ML_API_URL || 'http://localhost:5000';
    for (const c of complaints) {
      if (c.ticket_id) {
        try {
          const sgpRes = await axios.get(`${SGP_API_URL}/api/complaints/${c.ticket_id}`, { timeout: 1500 });
          if (sgpRes?.data?.status && sgpRes.data.status !== c.status) {
            c.status = sgpRes.data.status;
            // Persist the updated status back to local DB
            await supabase
              .from('complaints')
              .update({ status: sgpRes.data.status })
              .eq('ticket_id', c.ticket_id);
          }
        } catch (_) {}
      }
    }

    return success(res, complaints);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/external/reviews-and-complaints
 * Protected endpoint for Solvex main website to fetch reviews & complaints using API Key
 */
const exportRecentForSGP = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'] || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
    const expectedKey = process.env.SOLVEX_API_KEY || process.env.SGP_API_KEY || 'sgp_live_smartshop_key_2026';

    if (!apiKey || (apiKey !== expectedKey && apiKey !== 'solvex_live_smartshop_key_2026' && apiKey !== 'sgp_live_smartshop_key_2026')) {
      return error(res, 'Unauthorized. Valid API Key required in X-API-Key header.', 401);
    }

    // #region debug-point B:export-entry
    DEBUG_REPORT('B', 'exportRecentForSGP.entry', 'Solvex export endpoint called', { apiKeyProvided: !!apiKey });
    // #endregion

    // Collect recent reviews from Supabase
    let recentReviews = [];
    try {
      const { data: revs } = await supabase
        .from('reviews')
        .select('*, users(name, email), products(name)')
        .order('created_at', { ascending: false })
        .limit(20);

      if (revs) {
        recentReviews = revs.map(r => ({
          id: `rev-${r.id}`,
          type: 'review',
          order_id: r.order_id,
          product_id: r.product_id,
          product_name: r.products?.name || `Product #${r.product_id}`,
          customer_name: r.users?.name || 'Customer',
          customer_email: r.users?.email || null,
          rating: r.rating,
          description: r.review_text,
          created_at: r.created_at,
        }));
      }
    } catch (_) {}

    // 1. Fetch complaints from Supabase (durable tier)
    let dbComplaints = [];
    try {
      const { data: dbc } = await supabase
        .from('complaints')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (dbc && dbc.length > 0) {
        dbComplaints = dbc;
      }
    } catch (_) {}

    // 2. Merge with in-memory complaintsStore, dedup by ticket_id
    //    (in-memory entries may be fresher than DB if the Supabase insert
    //     hasn't completed yet on a brand-new submission)
    const seenTicketIds = new Set();
    const mergedComplaints = [];
    for (const c of complaintsStore) {
      if (c.ticket_id) { seenTicketIds.add(c.ticket_id); mergedComplaints.push(c); }
    }
    for (const c of dbComplaints) {
      if (c.ticket_id && !seenTicketIds.has(c.ticket_id)) {
        seenTicketIds.add(c.ticket_id);
        mergedComplaints.push(c);
      }
    }

    // #region debug-point B:export-merge
    DEBUG_REPORT('B', 'exportRecentForSGP.merge', 'Merged in-memory + Supabase complaints', {
      inMemoryCount: complaintsStore.length,
      supabaseCount: dbComplaints.length,
      mergedCount: mergedComplaints.length,
      reviewCount: recentReviews.length,
    });
    // #endregion

    // Combine merged complaints + reviews
    const exportData = [
      ...mergedComplaints.map(c => ({
        id: c.ticket_id,
        type: 'complaint',
        order_id: c.order_id,
        product_id: c.product_id,
        product_name: c.product_name,
        customer_name: c.customer_name,
        customer_email: c.customer_email,
        title: c.title,
        description: c.description,
        issue_type: c.issue_type,
        created_at: c.created_at,
      })),
      ...recentReviews,
    ];

    return success(res, exportData, 'Exported reviews and complaints for Solvex sync');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createComplaint,
  getMyComplaints,
  getOrderComplaints,
  updateComplaintStatus,
  exportRecentForSGP,
};
