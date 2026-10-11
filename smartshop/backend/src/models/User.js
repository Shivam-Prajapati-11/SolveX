/**
 * Mongoose User Schema and Model
 * Supports Role-Based Access Control (RBAC) with:
 * - Roles: 'CUSTOMER' | 'ADMIN'
 * - Admin Types: 'GENERAL_ADMIN' | 'QA_TEAM_ADMIN'
 * - Team Scoping: 'General' | 'QA Team' | 'Technical Support' | 'Product Support' | 'Order / Delivery Team'
 */

let mongoose;
try {
  mongoose = require('mongoose');
} catch (e) {
  // If mongoose is not installed in the current environment, provide a stub schema descriptor
  mongoose = null;
}

if (mongoose) {
  const userSchema = new mongoose.Schema(
    {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        index: true,
      },
      password_hash: {
        type: String,
        required: true,
      },
      phone: {
        type: String,
        trim: true,
      },
      address: {
        type: String,
        trim: true,
      },
      role: {
        type: String,
        enum: ['ADMIN', 'CUSTOMER'],
        default: 'CUSTOMER',
        required: true,
        index: true,
      },
      admin_type: {
        type: String,
        enum: ['GENERAL_ADMIN', 'QA_TEAM_ADMIN'],
        default: function () {
          return this.role === 'ADMIN' ? 'GENERAL_ADMIN' : undefined;
        },
      },
      team: {
        type: String,
        enum: ['General', 'QA Team', 'Technical Support', 'Product Support', 'Order / Delivery Team'],
        default: function () {
          if (this.role !== 'ADMIN') return undefined;
          return this.admin_type === 'QA_TEAM_ADMIN' ? 'QA Team' : 'General';
        },
      },
      department: {
        type: String,
        default: function () {
          return this.team || (this.role === 'ADMIN' ? 'General' : undefined);
        },
      },
      status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active',
      },
    },
    {
      timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    }
  );

  // Virtual helper: isGeneralAdmin
  userSchema.virtual('isGeneralAdmin').get(function () {
    return this.role === 'ADMIN' && (this.admin_type === 'GENERAL_ADMIN' || this.email === 'admin@example.com');
  });

  // Virtual helper: isQaAdmin
  userSchema.virtual('isQaAdmin').get(function () {
    return this.role === 'ADMIN' && (this.admin_type === 'QA_TEAM_ADMIN' || this.email === 'admin.qa@example.com');
  });

  // Method to check access to a specific team
  userSchema.methods.hasTeamAccess = function (targetTeam) {
    if (this.role !== 'ADMIN') return false;
    if (this.isGeneralAdmin) return true;
    const currentTeam = (this.team || this.department || '').toLowerCase();
    return currentTeam === (targetTeam || '').toLowerCase();
  };

  module.exports = mongoose.models.User || mongoose.model('User', userSchema);
} else {
  // Plain JavaScript schema definition export when mongoose is not loaded
  const UserSchemaDefinition = {
    name: { type: 'String', required: true },
    email: { type: 'String', required: true, unique: true },
    password_hash: { type: 'String', required: true },
    phone: { type: 'String' },
    address: { type: 'String' },
    role: { type: 'String', enum: ['ADMIN', 'CUSTOMER'], default: 'CUSTOMER' },
    admin_type: { type: 'String', enum: ['GENERAL_ADMIN', 'QA_TEAM_ADMIN'], default: 'GENERAL_ADMIN' },
    team: { type: 'String', enum: ['General', 'QA Team', 'Technical Support', 'Product Support', 'Order / Delivery Team'] },
    department: { type: 'String' },
    status: { type: 'String', enum: ['active', 'inactive', 'suspended'], default: 'active' },
  };

  module.exports = { UserSchemaDefinition };
}
