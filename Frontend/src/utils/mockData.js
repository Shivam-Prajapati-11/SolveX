// Mock data for the entire application
export const COMPLAINTS = [
  {
    id: 'C-2024-001',
    title: 'Internet service down for 3 days',
    description: 'My internet connection has been completely down for the past 3 days. I work from home and this is severely impacting my productivity. I have tried restarting the router multiple times and contacted customer service but have not received any proper resolution.',
    category: 'Technical Support',
    priority: 'High',
    status: 'Resolved',
    department: 'IT Support',
    userId: 1,
    userName: 'Alex Johnson',
    userEmail: 'user@demo.com',
    assignedTo: 'Mike Chen',
    createdAt: '2024-07-28T10:30:00Z',
    updatedAt: '2024-07-30T14:20:00Z',
    resolvedAt: '2024-07-30T14:20:00Z',
    confidence: 94,
    estimatedResolution: '2-3 business days',
    suggestedSolution: 'Check router configuration, reset to factory settings, or dispatch a technician.',
    attachments: ['screenshot1.png', 'error_log.txt'],
    comments: [
      { id: 1, user: 'Mike Chen', role: 'Support Agent', text: 'We have identified the issue with your line. A technician will be dispatched tomorrow.', time: '2024-07-29T09:00:00Z' },
      { id: 2, user: 'Alex Johnson', role: 'User', text: 'Thank you. Please make sure someone is available between 2-4 PM.', time: '2024-07-29T09:15:00Z' },
      { id: 3, user: 'Mike Chen', role: 'Support Agent', text: 'Issue resolved. Signal strength restored to optimal levels.', time: '2024-07-30T14:00:00Z' },
    ],
    timeline: [
      { status: 'Submitted', time: '2024-07-28T10:30:00Z', note: 'Complaint submitted by user' },
      { status: 'Categorized', time: '2024-07-28T10:31:00Z', note: 'AI categorized as Technical Support - High Priority' },
      { status: 'Assigned', time: '2024-07-28T11:00:00Z', note: 'Assigned to Mike Chen' },
      { status: 'In Progress', time: '2024-07-29T09:00:00Z', note: 'Technician dispatched' },
      { status: 'Resolved', time: '2024-07-30T14:20:00Z', note: 'Issue resolved successfully' },
    ],
  },
  {
    id: 'C-2024-002',
    title: 'Billing overcharge on last invoice',
    description: 'I have been charged $150 extra on my last invoice without any explanation. The bill shows charges for services I did not subscribe to. This needs to be refunded immediately.',
    category: 'Billing',
    priority: 'High',
    status: 'In Progress',
    department: 'Finance',
    userId: 1,
    userName: 'Alex Johnson',
    userEmail: 'user@demo.com',
    assignedTo: 'Sarah Williams',
    createdAt: '2024-08-01T08:45:00Z',
    updatedAt: '2024-08-02T10:00:00Z',
    resolvedAt: null,
    confidence: 89,
    estimatedResolution: '3-5 business days',
    suggestedSolution: 'Review billing records and issue refund for unauthorized charges.',
    attachments: ['invoice_july.pdf'],
    comments: [
      { id: 1, user: 'Sarah Williams', role: 'Finance Agent', text: 'We are reviewing your billing records. This will take 2-3 business days.', time: '2024-08-01T14:00:00Z' },
    ],
    timeline: [
      { status: 'Submitted', time: '2024-08-01T08:45:00Z', note: 'Complaint submitted' },
      { status: 'Categorized', time: '2024-08-01T08:46:00Z', note: 'AI categorized as Billing - High Priority' },
      { status: 'Assigned', time: '2024-08-01T09:00:00Z', note: 'Assigned to Finance department' },
      { status: 'In Progress', time: '2024-08-01T14:00:00Z', note: 'Under review by Finance team' },
    ],
  },
  {
    id: 'C-2024-003',
    title: 'Product quality below standard',
    description: 'The product I received last week is defective. The build quality is very poor and it stopped working after just 3 days. I need a replacement or a full refund as per the warranty policy.',
    category: 'Product Quality',
    priority: 'Medium',
    status: 'Pending',
    department: 'Quality Assurance',
    userId: 1,
    userName: 'Alex Johnson',
    userEmail: 'user@demo.com',
    assignedTo: null,
    createdAt: '2024-08-03T11:20:00Z',
    updatedAt: '2024-08-03T11:20:00Z',
    resolvedAt: null,
    confidence: 82,
    estimatedResolution: '5-7 business days',
    suggestedSolution: 'Inspect product quality, initiate replacement or refund process.',
    attachments: ['product_photo.jpg', 'receipt.pdf'],
    comments: [],
    timeline: [
      { status: 'Submitted', time: '2024-08-03T11:20:00Z', note: 'Complaint submitted' },
      { status: 'Categorized', time: '2024-08-03T11:21:00Z', note: 'AI categorized as Product Quality - Medium Priority' },
    ],
  },
  {
    id: 'C-2024-004',
    title: 'Rude customer service representative',
    description: 'During my call with customer service on August 2nd, the representative was extremely rude and unhelpful. They hung up before my issue was resolved. This behavior is unacceptable.',
    category: 'Customer Service',
    priority: 'Medium',
    status: 'In Progress',
    department: 'Customer Relations',
    userId: 1,
    userName: 'Alex Johnson',
    userEmail: 'user@demo.com',
    assignedTo: 'James Park',
    createdAt: '2024-08-02T15:00:00Z',
    updatedAt: '2024-08-04T09:00:00Z',
    resolvedAt: null,
    confidence: 91,
    estimatedResolution: '1-2 business days',
    suggestedSolution: 'Review call recording, address behavior with representative, provide callback.',
    attachments: [],
    comments: [],
    timeline: [
      { status: 'Submitted', time: '2024-08-02T15:00:00Z', note: 'Complaint submitted' },
      { status: 'Categorized', time: '2024-08-02T15:01:00Z', note: 'AI categorized as Customer Service - Medium Priority' },
      { status: 'Assigned', time: '2024-08-02T16:00:00Z', note: 'Assigned to Customer Relations' },
      { status: 'In Progress', time: '2024-08-04T09:00:00Z', note: 'Call recording being reviewed' },
    ],
  },
  {
    id: 'C-2024-005',
    title: 'App crashes on login',
    description: 'The mobile application crashes every time I try to login. I have reinstalled the app three times but the issue persists. I am using iPhone 15 with iOS 17.',
    category: 'Technical Support',
    priority: 'High',
    status: 'Pending',
    department: 'IT Support',
    userId: 1,
    userName: 'Alex Johnson',
    userEmail: 'user@demo.com',
    assignedTo: null,
    createdAt: '2024-08-05T07:30:00Z',
    updatedAt: '2024-08-05T07:30:00Z',
    resolvedAt: null,
    confidence: 96,
    estimatedResolution: '1-3 business days',
    suggestedSolution: 'Investigate iOS 17 compatibility issue, push hotfix or provide workaround.',
    attachments: ['crash_log.txt'],
    comments: [],
    timeline: [
      { status: 'Submitted', time: '2024-08-05T07:30:00Z', note: 'Complaint submitted' },
      { status: 'Categorized', time: '2024-08-05T07:30:00Z', note: 'AI categorized as Technical Support - High Priority' },
    ],
  },
  {
    id: 'C-2024-006',
    title: 'Delivery delayed by 2 weeks',
    description: 'My order #ORD-789456 was supposed to be delivered on July 20th but it is still not here. The tracking shows "In Transit" for 2 weeks. I need this urgently for a business event.',
    category: 'Delivery & Logistics',
    priority: 'High',
    status: 'Resolved',
    department: 'Logistics',
    userId: 1,
    userName: 'Alex Johnson',
    userEmail: 'user@demo.com',
    assignedTo: 'Lisa Chen',
    createdAt: '2024-07-25T13:00:00Z',
    updatedAt: '2024-07-27T16:00:00Z',
    resolvedAt: '2024-07-27T16:00:00Z',
    confidence: 88,
    estimatedResolution: '1-2 business days',
    suggestedSolution: 'Locate shipment, expedite delivery, provide compensation if applicable.',
    attachments: [],
    comments: [],
    timeline: [
      { status: 'Submitted', time: '2024-07-25T13:00:00Z', note: 'Complaint submitted' },
      { status: 'Resolved', time: '2024-07-27T16:00:00Z', note: 'Package located and delivered with priority shipping' },
    ],
  },
]

export const CATEGORIES = [
  { id: 1, name: 'Technical Support', department: 'IT Support', color: '#2563EB', icon: '💻', totalComplaints: 145, resolved: 128, priority: 'High', description: 'Hardware, software, network and system issues' },
  { id: 2, name: 'Billing', department: 'Finance', color: '#10B981', icon: '💰', totalComplaints: 89, resolved: 85, priority: 'High', description: 'Invoice, payment, refund and billing disputes' },
  { id: 3, name: 'Product Quality', department: 'Quality Assurance', color: '#F59E0B', icon: '📦', totalComplaints: 67, resolved: 58, priority: 'Medium', description: 'Defective products, quality complaints' },
  { id: 4, name: 'Customer Service', department: 'Customer Relations', color: '#7C3AED', icon: '🎧', totalComplaints: 112, resolved: 98, priority: 'Medium', description: 'Service experience and support quality' },
  { id: 5, name: 'Delivery & Logistics', department: 'Logistics', color: '#EF4444', icon: '🚚', totalComplaints: 78, resolved: 71, priority: 'High', description: 'Shipping delays, lost packages, delivery issues' },
  { id: 6, name: 'Account & Access', department: 'IT Support', color: '#06B6D4', icon: '🔐', totalComplaints: 45, resolved: 44, priority: 'Critical', description: 'Login issues, account security, access rights' },
]

export const USERS = [
  { id: 1, name: 'Alex Johnson', email: 'user@demo.com', role: 'user', status: 'Active', complaints: 12, resolved: 9, joinDate: '2024-01-15', department: 'Marketing', phone: '+1 (555) 123-4567' },
  { id: 2, name: 'Sarah Admin', email: 'admin@demo.com', role: 'admin', status: 'Active', complaints: 0, resolved: 0, joinDate: '2023-06-01', department: 'Operations', phone: '+1 (555) 987-6543' },
  { id: 3, name: 'Michael Brown', email: 'michael@demo.com', role: 'user', status: 'Active', complaints: 8, resolved: 7, joinDate: '2024-02-20', department: 'Engineering', phone: '+1 (555) 234-5678' },
  { id: 4, name: 'Emma Wilson', email: 'emma@demo.com', role: 'user', status: 'Suspended', complaints: 3, resolved: 2, joinDate: '2024-03-10', department: 'Sales', phone: '+1 (555) 345-6789' },
  { id: 5, name: 'David Lee', email: 'david@demo.com', role: 'user', status: 'Active', complaints: 15, resolved: 14, joinDate: '2023-11-05', department: 'Finance', phone: '+1 (555) 456-7890' },
  { id: 6, name: 'Jennifer Taylor', email: 'jennifer@demo.com', role: 'user', status: 'Active', complaints: 6, resolved: 5, joinDate: '2024-04-12', department: 'HR', phone: '+1 (555) 567-8901' },
  { id: 7, name: 'Robert Martinez', email: 'robert@demo.com', role: 'user', status: 'Active', complaints: 20, resolved: 18, joinDate: '2023-09-15', department: 'Operations', phone: '+1 (555) 678-9012' },
  { id: 8, name: 'Lisa Anderson', email: 'lisa@demo.com', role: 'agent', status: 'Active', complaints: 0, resolved: 0, joinDate: '2023-07-20', department: 'IT Support', phone: '+1 (555) 789-0123' },
]

export const MONTHLY_DATA = [
  { month: 'Jan', complaints: 45, resolved: 38, pending: 7 },
  { month: 'Feb', complaints: 52, resolved: 48, pending: 4 },
  { month: 'Mar', complaints: 61, resolved: 55, pending: 6 },
  { month: 'Apr', complaints: 48, resolved: 45, pending: 3 },
  { month: 'May', complaints: 70, resolved: 63, pending: 7 },
  { month: 'Jun', complaints: 65, resolved: 60, pending: 5 },
  { month: 'Jul', complaints: 82, resolved: 75, pending: 7 },
  { month: 'Aug', complaints: 58, resolved: 52, pending: 6 },
]

export const CATEGORY_DISTRIBUTION = [
  { name: 'Technical', value: 145, color: '#2563EB' },
  { name: 'Billing', value: 89, color: '#10B981' },
  { name: 'Product', value: 67, color: '#F59E0B' },
  { name: 'Service', value: 112, color: '#7C3AED' },
  { name: 'Delivery', value: 78, color: '#EF4444' },
  { name: 'Account', value: 45, color: '#06B6D4' },
]

export const STATS = {
  totalComplaints: 536,
  resolved: 484,
  pending: 38,
  inProgress: 14,
  resolutionRate: 90.3,
  avgResolutionTime: '2.4 days',
  userSatisfaction: 4.7,
  activeUsers: 1247,
}

export const EMPLOYEE_PERFORMANCE = [
  { name: 'Mike Chen', department: 'IT Support', resolved: 89, avgTime: '1.8 days', rating: 4.8 },
  { name: 'Sarah Williams', department: 'Finance', resolved: 72, avgTime: '2.1 days', rating: 4.6 },
  { name: 'James Park', department: 'Customer Relations', resolved: 95, avgTime: '1.5 days', rating: 4.9 },
  { name: 'Lisa Chen', department: 'Logistics', resolved: 68, avgTime: '2.3 days', rating: 4.7 },
]

export const TESTIMONIALS = [
  { id: 1, name: 'Marcus Chen', role: 'Operations Manager', company: 'TechFlow Inc.', text: 'This platform reduced our complaint resolution time by 60%. The AI categorization is incredibly accurate and saves our team hours every day.', rating: 5, avatar: 'MC' },
  { id: 2, name: 'Priya Sharma', role: 'Customer Success Lead', company: 'Global Retail Co.', text: 'The dashboard analytics give us real-time insights we never had before. Our team efficiency has improved dramatically since implementing this solution.', rating: 5, avatar: 'PS' },
  { id: 3, name: 'James Rodriguez', role: 'CEO', company: 'StartupHub', text: 'Finally, a complaint management system that actually works. The AI predictions are spot-on and the interface is beautiful. Highly recommended!', rating: 5, avatar: 'JR' },
  { id: 4, name: 'Emily Watson', role: 'Support Director', company: 'MediaStream Ltd.', text: 'We handle 500+ complaints daily. With this platform, nothing falls through the cracks. The automated routing alone saves us 3 hours per day.', rating: 5, avatar: 'EW' },
]

export const HEATMAP_DATA = Array.from({ length: 7 }, (_, day) =>
  Array.from({ length: 24 }, (_, hour) => ({
    day,
    hour,
    value: Math.floor(Math.random() * 20),
  }))
).flat()

export const AI_CATEGORIES = [
  { label: 'Technical Support', confidence: 94, color: '#2563EB' },
  { label: 'Billing Issue', confidence: 3, color: '#10B981' },
  { label: 'Product Quality', confidence: 2, color: '#F59E0B' },
  { label: 'Customer Service', confidence: 1, color: '#7C3AED' },
]

export const DEPARTMENTS = ['IT Support', 'Finance', 'Quality Assurance', 'Customer Relations', 'Logistics', 'Operations', 'HR', 'Legal']

export const FAQ = [
  {
    q: 'How does AI categorization work?',
    a: 'Our AI analyzes your complaint text using advanced NLP models trained on millions of complaints. It identifies keywords, sentiment, and context to automatically assign the most accurate category with a confidence score.',
  },
  {
    q: 'How long does it take to resolve a complaint?',
    a: 'Average resolution time varies by category. Technical issues typically resolve in 1-3 business days, billing in 3-5 days, and general complaints in 2-4 days. You can track progress in real-time on your dashboard.',
  },
  {
    q: 'Can I submit complaints in multiple languages?',
    a: 'Yes! Our platform supports 25+ languages with automatic detection and translation. Submit in your preferred language and our agents will handle it seamlessly.',
  },
  {
    q: 'Is my data secure?',
    a: 'Absolutely. We use AES-256 encryption for all data, SSL/TLS for transmission, and comply with GDPR and CCPA regulations. Your information is never shared with third parties.',
  },
  {
    q: 'Can I attach files to my complaint?',
    a: 'Yes, you can attach images, documents (PDF, DOC), screenshots, and other files up to 10MB each. This helps agents understand your issue better and resolve it faster.',
  },
  {
    q: 'How do I track the status of my complaint?',
    a: 'Log into your dashboard to see real-time status updates, timeline history, agent comments, and resolution progress for all your complaints.',
  },
]
