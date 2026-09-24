// Mock data for the entire application
export const COMPLAINTS = []


export const CATEGORIES = [
  { id: 1, name: 'Battery Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Battery life or condition problems' },
  { id: 2, name: 'Charging Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Charging or charger problems' },
  { id: 3, name: 'Power Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Powering on, off, or staying powered' },
  { id: 4, name: 'Performance Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Slow, lagging, or freezing performance' },
  { id: 5, name: 'Connectivity Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Network or device connection problems' },
  { id: 6, name: 'Software Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Software, firmware, or application problems' },
  { id: 7, name: 'Display Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Screen or display problems' },
  { id: 8, name: 'Audio Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Speaker, microphone, or sound problems' },
  { id: 9, name: 'Physical Damage', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Physical damage to the product' },
  { id: 10, name: 'Defective Product', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Unspecified product failure' },
  { id: 11, name: 'Build Quality Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Construction or durability problems' },
  { id: 12, name: 'Product Quality Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'General product quality complaints' },
  { id: 13, name: 'Packaging Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Packaging or protection problems' },
  { id: 14, name: 'Delivery Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Shipping or delivery problems' },
  { id: 15, name: 'Wrong Product', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Received a different product or variant' },
  { id: 16, name: 'Missing Item', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Expected item or accessory is missing' },
  { id: 17, name: 'Compatibility Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Product does not work with another system' },
  { id: 18, name: 'Feature Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Specific advertised feature does not work' },
  { id: 19, name: 'Product Information Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Listing or specification information is incorrect' },
  { id: 20, name: 'Return/Refund Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Return or refund problems' },
  { id: 21, name: 'Warranty/Service Issue', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Medium', description: 'Warranty, repair, or service problems' },
  { id: 22, name: 'Irrelevant or Unclear', department: 'General', color: '#2563EB', icon: '•', totalComplaints: 0, resolved: 0, priority: 'Low', description: 'Positive, unclear, or unclassifiable review' },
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
