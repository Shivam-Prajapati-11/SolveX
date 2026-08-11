// AI complaint classifier — keyword/topic scoring over complaint text.
// Trained-category scoring mirrors the categories used across the app.

const CATEGORY_RULES = [
  {
    name: 'Account & Access',
    keywords: ['account', 'access', 'locked', 'suspended', 'blocked', 'login', 'password', 'security', 'hack', 'unauthorized', 'otp', 'authentication', '2fa'],
    department: 'IT Support',
    priority: 'Critical',
    solution: 'Security team will restore your access with priority handling.',
    estimate: '4-8 hours',
  },
  {
    name: 'Technical Support',
    keywords: ['internet', 'network', 'app', 'crash', 'server', 'error', 'bug', 'software', 'hardware', 'vpn', 'wifi', 'router', 'slow', 'website', 'system', 'computer', 'laptop', 'email not', 'compatibility'],
    department: 'IT Support',
    priority: 'High',
    solution: 'Our IT team will diagnose the issue and provide a solution within the estimated timeline.',
    estimate: '1-3 business days',
  },
  {
    name: 'Billing',
    keywords: ['bill', 'invoice', 'charge', 'payment', 'refund', 'price', 'fee', 'subscription', 'overcharge', 'money', 'reimburs', 'payroll', 'salary', 'charged'],
    department: 'Finance',
    priority: 'High',
    solution: 'Finance team will review your account and process any applicable refunds.',
    estimate: '3-5 business days',
  },
  {
    name: 'Delivery & Logistics',
    keywords: ['delivery', 'shipping', 'package', 'order', 'tracking', 'delay', 'lost', 'dispatch', 'shipment', 'courier'],
    department: 'Logistics',
    priority: 'High',
    solution: 'Logistics team will locate your shipment and expedite resolution.',
    estimate: '1-2 business days',
  },
  {
    name: 'Product Quality',
    keywords: ['defective', 'broken', 'quality', 'faulty', 'damage', 'product', 'replacement', 'warranty', 'cracked', 'not working', 'stopped working', 'build quality'],
    department: 'Quality Assurance',
    priority: 'Medium',
    solution: 'QA team will assess the defect and initiate a replacement or refund.',
    estimate: '5-7 business days',
  },
  {
    name: 'Customer Service',
    keywords: ['rude', 'unhelpful', 'service', 'representative', 'agent', 'support', 'attitude', 'treatment', 'hung up', 'behavior'],
    department: 'Customer Relations',
    priority: 'Medium',
    solution: 'Management will review the interaction and take corrective action.',
    estimate: '1-2 business days',
  },
]

const URGENT_WORDS = ['danger', 'accident', 'emergency', 'hazard', 'unsafe', 'injured', 'urgent', 'critical', 'immediately']

const normalize = (text = '') => text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ')

export function classifyComplaint(text = '') {
  const content = normalize(text)
  if (!content.trim()) {
    return {
      category: 'Technical Support',
      confidence: 50,
      priority: 'Medium',
      department: 'IT Support',
      suggestedSolution: CATEGORY_RULES[1].solution,
      estimatedResolution: '3-5 business days',
      allCategories: [],
    }
  }

  const scored = CATEGORY_RULES.map(rule => {
    const hits = rule.keywords.filter(word => content.includes(word)).length
    return { rule, hits }
  })

  const best = scored.sort((a, b) => b.hits - a.hits)[0]
  const rule = best.hits > 0 ? best.rule : CATEGORY_RULES[1]

  const isUrgent = URGENT_WORDS.some(word => content.includes(word))
  const priority = isUrgent ? 'Critical' : best.hits > 1 ? rule.priority : best.hits === 1 ? (rule.priority === 'Critical' ? 'High' : rule.priority) : 'Medium'
  const confidence = Math.min(97, Math.max(55, 62 + best.hits * 7 + (isUrgent ? 5 : 0)))

  // Build ranked alternatives for the UI "all categories" breakdown
  const maxHits = Math.max(best.hits, 1)
  const allCategories = scored
    .map(({ rule: r, hits }) => ({
      name: r.name,
      confidence: Math.max(1, Math.min(99, Math.round((hits / maxHits) * confidence))),
    }))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 4)

  return {
    category: rule.name,
    confidence,
    priority,
    department: rule.department,
    suggestedSolution: rule.solution,
    estimatedResolution: isUrgent ? '4-8 hours' : rule.estimate,
    allCategories,
  }
}
