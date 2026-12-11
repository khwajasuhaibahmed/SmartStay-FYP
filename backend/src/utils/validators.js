const { body } = require('express-validator');

// =========================================================
// SHARED INPUT RULES (server side)
// Same rules are checked in the web and mobile forms.
// =========================================================

// Names: must start with a letter; only letters and spaces.
const NAME_PATTERN = /^[A-Za-z][A-Za-z ]*$/;

// Pakistani mobile number, e.g. 0300-1234567 or 03001234567
const PHONE_PATTERN = /^03\d{2}-?\d{7}$/;

// Hostel join code, e.g. IGH-4821
const HOSTEL_CODE_PATTERN = /^[A-Z]{2,6}-\d{4}$/;

const nameRule = (field = 'fullName', label = 'Name') =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .bail()
    .matches(NAME_PATTERN)
    .withMessage(`${label} must start with a letter and contain only letters and spaces`)
    .bail()
    .isLength({ min: 2, max: 100 })
    .withMessage(`${label} must be between 2 and 100 characters`);

const emailRule = (field = 'email') =>
  body(field)
    .trim()
    .toLowerCase()
    .notEmpty()
    .withMessage('Email is required')
    .bail()
    .contains('@')
    .withMessage('Email must contain the @ sign (e.g. name@gmail.com)')
    .bail()
    .isEmail()
    .withMessage('Please enter a valid email address (e.g. name@gmail.com)');

const passwordRule = (field = 'password', label = 'Password') =>
  body(field)
    .isLength({ min: 6 })
    .withMessage(`${label} must be at least 6 characters`)
    .bail()
    .isLength({ max: 72 })
    .withMessage(`${label} must be at most 72 characters`);

const phoneRule = (field = 'phone') =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .matches(PHONE_PATTERN)
    .withMessage('Phone must look like 0300-1234567');

const hostelCodeRule = (field = 'hostelCode') =>
  body(field)
    .trim()
    .toUpperCase()
    .notEmpty()
    .withMessage('Hostel code is required. Ask your warden for it.')
    .bail()
    .matches(HOSTEL_CODE_PATTERN)
    .withMessage('Hostel code must look like IGH-4821');

// =========================================================
// HOSTEL & ROOM RULES (Module 2)
// =========================================================

// Branch / room type names: start with a letter; letters, digits, spaces, - . '
const PLACE_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9 .'-]*$/;

// Room numbers, e.g. 101, G-04, A12
const ROOM_NUMBER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

const SPACE_STATUSES = ['available', 'occupied', 'reserved', 'maintenance'];

// Facilities a room type can offer (same list in the web form).
const FACILITIES = [
  'WiFi',
  'Attached Bathroom',
  'Study Table',
  'Wardrobe',
  'Geyser',
  'Balcony',
  'Laundry',
  'Meals Included',
];

const placeNameRule = (field, label) =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .bail()
    .matches(PLACE_NAME_PATTERN)
    .withMessage(`${label} must start with a letter`)
    .bail()
    .isLength({ min: 2, max: 100 })
    .withMessage(`${label} must be between 2 and 100 characters`);

const cityRule = (field = 'city') =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .matches(NAME_PATTERN)
    .withMessage('City can contain only letters and spaces');

// A resident's own area/city at sign-up: required, so Choose Hostel can show
// hostels near them. Letters, digits, spaces, - . ' (e.g. "Gulshan-e-Iqbal").
const residentAreaRule = (field = 'city') =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage('Please enter your area or city')
    .bail()
    .matches(PLACE_NAME_PATTERN)
    .withMessage('Area/city must start with a letter')
    .bail()
    .isLength({ min: 2, max: 100 })
    .withMessage('Area/city must be between 2 and 100 characters');

const idRule = (field, label) =>
  body(field).isInt({ min: 1 }).withMessage(`Please pick a ${label}`).toInt();

const statusRule = () =>
  body('status')
    .isIn(SPACE_STATUSES)
    .withMessage('Status must be Available, Occupied, Reserved or Under Maintenance');

const roomTypeRules = () => [
  placeNameRule('name', 'Room type name'),
  body('isAc').isBoolean().withMessage('Choose AC or Non-AC').toBoolean(),
  body('sharingCapacity')
    .isInt({ min: 1, max: 12 })
    .withMessage('Sharing must be between 1 and 12 persons')
    .toInt(),
  body('facilities')
    .optional()
    .isArray()
    .withMessage('Facilities must be a list')
    .bail()
    .custom((list) => list.every((f) => FACILITIES.includes(f)))
    .withMessage('Unknown facility'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be at most 500 characters'),
  body('monthlyRate')
    .isFloat({ min: 0, max: 10000000 })
    .withMessage('Monthly rent must be a number, 0 or more')
    .toFloat(),
  body('securityDeposit')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 10000000 })
    .withMessage('Security deposit must be a number, 0 or more')
    .toFloat(),
];

// =========================================================
// RESIDENT & PAYMENT RULES (Module 3)
// =========================================================

// Pakistani CNIC, e.g. 42101-1234567-1 or 4210112345671
const CNIC_PATTERN = /^\d{5}-?\d{7}-?\d{1}$/;

const PAYMENT_TYPES = ['rent', 'security_deposit', 'fine', 'refund'];
const PAYMENT_STATUSES = ['paid', 'pending', 'overdue'];

const onboardResidentRules = () => [
  idRule('userId', 'resident'),
  idRule('bedId', 'bed'),
  body('cnic')
    .optional({ values: 'falsy' })
    .trim()
    .matches(CNIC_PATTERN)
    .withMessage('CNIC must look like 42101-1234567-1'),
  body('guardianName')
    .optional({ values: 'falsy' })
    .trim()
    .matches(NAME_PATTERN)
    .withMessage('Guardian name must start with a letter and contain only letters and spaces')
    .bail()
    .isLength({ max: 150 })
    .withMessage('Guardian name must be at most 150 characters'),
  body('guardianContact')
    .optional({ values: 'falsy' })
    .trim()
    .matches(PHONE_PATTERN)
    .withMessage('Guardian contact must look like 0300-1234567'),
  body('emergencyContact')
    .optional({ values: 'falsy' })
    .trim()
    .matches(PHONE_PATTERN)
    .withMessage('Emergency contact must look like 0300-1234567'),
  body('checkInDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid check-in date'),
];

const paymentRules = () => [
  idRule('residentId', 'resident'),
  body('amount')
    .isFloat({ min: 0, max: 10000000 })
    .withMessage('Amount must be a number, 0 or more')
    .toFloat(),
  body('type').isIn(PAYMENT_TYPES).withMessage('Invalid payment type'),
  body('status')
    .optional()
    .isIn(PAYMENT_STATUSES)
    .withMessage('Invalid payment status'),
  body('dueDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid due date'),
];

const reviewRules = () => [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt(),
  body('comment')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Comment must be at most 1000 characters'),
];

// =========================================================
// RESIDENT PORTAL RULES (Module 4)
// =========================================================

const COMPLAINT_PRIORITIES = ['low', 'medium', 'high'];
const TICKET_STATUSES = ['open', 'in_progress', 'resolved'];

const complaintRules = () => [
  body('category')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Category must be at most 100 characters'),
  body('priority')
    .optional()
    .isIn(COMPLAINT_PRIORITIES)
    .withMessage('Priority must be low, medium or high'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Please describe the issue')
    .bail()
    .isLength({ max: 1000 })
    .withMessage('Description must be at most 1000 characters'),
];

const ticketStatusRule = () =>
  body('status').isIn(TICKET_STATUSES).withMessage('Status must be open, in progress or resolved');

const maintenanceRules = () => [
  body('issueDescription')
    .trim()
    .notEmpty()
    .withMessage('Please describe the issue')
    .bail()
    .isLength({ max: 1000 })
    .withMessage('Description must be at most 1000 characters'),
];

const noticeRules = () => [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Please enter a title')
    .bail()
    .isLength({ max: 150 })
    .withMessage('Title must be at most 150 characters'),
  body('body')
    .trim()
    .notEmpty()
    .withMessage('Please enter the notice text')
    .bail()
    .isLength({ max: 2000 })
    .withMessage('Notice text must be at most 2000 characters'),
  body('branchId')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 })
    .withMessage('Please pick a valid branch')
    .toInt(),
];

const SLEEP_SCHEDULES = ['early_bird', 'night_owl', 'flexible'];
const STUDY_HABITS = ['silence', 'music', 'group_study', 'flexible'];
const SOCIAL_HABITS = ['introvert', 'extrovert', 'balanced'];

const roommatePreferenceRules = () => [
  body('sleepSchedule')
    .optional({ values: 'falsy' })
    .isIn(SLEEP_SCHEDULES)
    .withMessage('Sleep schedule must be early bird, night owl or flexible'),
  body('cleanlinessLevel')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 5 })
    .withMessage('Cleanliness level must be between 1 and 5')
    .toInt(),
  body('noiseTolerance')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 5 })
    .withMessage('Noise tolerance must be between 1 and 5')
    .toInt(),
  body('studyHabits')
    .optional({ values: 'falsy' })
    .isIn(STUDY_HABITS)
    .withMessage('Invalid study habits option'),
  body('socialHabits')
    .optional({ values: 'falsy' })
    .isIn(SOCIAL_HABITS)
    .withMessage('Invalid social habits option'),
  body('smokes').optional().isBoolean().withMessage('Smokes must be true or false').toBoolean(),
  body('notes')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be at most 500 characters'),
];

const REQUEST_STATUSES = ['pending', 'approved', 'rejected'];

const roomChangeRequestRules = () => [
  idRule('requestedRoomTypeId', 'room type'),
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Please explain why you want to change rooms')
    .bail()
    .isLength({ max: 1000 })
    .withMessage('Reason must be at most 1000 characters'),
];

const requestStatusRule = () =>
  body('status').isIn(REQUEST_STATUSES).withMessage('Status must be pending, approved or rejected');

module.exports = {
  nameRule,
  emailRule,
  passwordRule,
  phoneRule,
  hostelCodeRule,
  ROOM_NUMBER_PATTERN,
  FACILITIES,
  placeNameRule,
  cityRule,
  residentAreaRule,
  idRule,
  statusRule,
  roomTypeRules,
  onboardResidentRules,
  paymentRules,
  reviewRules,
  COMPLAINT_PRIORITIES,
  TICKET_STATUSES,
  complaintRules,
  ticketStatusRule,
  maintenanceRules,
  noticeRules,
  SLEEP_SCHEDULES,
  STUDY_HABITS,
  SOCIAL_HABITS,
  roommatePreferenceRules,
  REQUEST_STATUSES,
  roomChangeRequestRules,
  requestStatusRule,
};
