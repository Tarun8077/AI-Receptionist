/**
 * Single import point for all models. Importing this file also registers
 * every schema with Mongoose (required before populate() can resolve refs).
 */
export { Business, type BusinessDoc } from './business.model';
export { User, type UserDoc } from './user.model';
export { Service, type ServiceDoc } from './service.model';
export { Staff, type StaffDoc } from './staff.model';
export { Customer, type CustomerDoc } from './customer.model';
export { Appointment, type AppointmentDoc } from './appointment.model';
export { CallLog, type CallLogDoc } from './call-log.model';
export { Plan, type PlanDoc } from './plan.model';
export { Subscription, type SubscriptionDoc } from './subscription.model';
