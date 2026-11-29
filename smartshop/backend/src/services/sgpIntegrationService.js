const axios = require('axios');

const SGP_API_URL = process.env.SOLVEX_API_URL || process.env.SGP_API_URL || process.env.ML_API_URL || 'http://localhost:5000';
const SGP_API_KEY = process.env.SOLVEX_API_KEY || process.env.SGP_API_KEY || 'sgp_live_smartshop_key_2026';

/**
 * Service to transmit customer reviews and complaints from SmartShop
 * to the main Solvex Platform (Complaint Categorizer & Resolution System)
 * authenticated using the API Key.
 */
class SGPIntegrationService {
  /**
   * Send a review to the main Solvex platform
   */
  async sendReviewToSGP(data) {
    try {
      const payload = {
        type: 'review',
        order_id: data.order_id ? String(data.order_id) : null,
        product_id: data.product_id ? String(data.product_id) : null,
        product_name: data.product_name || 'Product',
        customer_name: data.customer_name || 'SmartShop Customer',
        customer_email: data.customer_email || null,
        rating: data.rating,
        title: `Review: ${data.product_name || 'Product'} (${data.rating}★)`,
        description: data.review_text,
        text: data.review_text,
      };

      console.log(`[Solvex Integration] Sending review for Order #${data.order_id} using API Key...`);

      const response = await axios.post(
        `${SGP_API_URL}/api/integrations/smartshop/ingest`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': SGP_API_KEY,
          },
          timeout: 8000,
        }
      );

      console.log(`[Solvex Integration] ✅ Review accepted by Solvex. Ticket: ${response.data.complaint_id}, Category: ${response.data.category}`);
      return response.data;
    } catch (err) {
      console.warn(`[Solvex Integration] ⚠️ Could not push review to Solvex (${err.message}). Falling back gracefully.`);
      return null;
    }
  }

  /**
   * Send a complaint to the main Solvex platform
   */
  async sendComplaintToSGP(data) {
    try {
      const payload = {
        type: 'complaint',
        order_id: data.order_id ? String(data.order_id) : null,
        product_id: data.product_id ? String(data.product_id) : null,
        product_name: data.product_name || 'Product',
        customer_name: data.customer_name || 'SmartShop Customer',
        customer_email: data.customer_email || null,
        title: data.title || `Issue on Order #${data.order_id}`,
        description: data.description,
        issue_type: data.issue_type || null,
      };

      console.log(`[Solvex Integration] Sending complaint for Order #${data.order_id} using API Key...`);

      const response = await axios.post(
        `${SGP_API_URL}/api/integrations/smartshop/ingest`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': SGP_API_KEY,
          },
          timeout: 8000,
        }
      );

      console.log(`[Solvex Integration] ✅ Complaint registered in Solvex. Ticket: ${response.data.complaint_id}, Priority: ${response.data.priority}, Dept: ${response.data.department}`);
      return response.data;
    } catch (err) {
      console.warn(`[Solvex Integration] ⚠️ Could not push complaint to Solvex (${err.message}). Generating fallback ticket.`);
      return null;
    }
  }

  /**
   * Test connection to Solvex backend with API key
   */
  async testConnection() {
    try {
      const response = await axios.get(`${SGP_API_URL}/api/health`, { timeout: 3000 });
      return { connected: true, data: response.data };
    } catch (err) {
      return { connected: false, error: err.message };
    }
  }
}

module.exports = new SGPIntegrationService();
