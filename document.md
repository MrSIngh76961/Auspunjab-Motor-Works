Customer Registration
Customer
↓
Register
↓
Name
Email
Phone
Password
↓
Account Created
↓
Login
↓
Customer Dashboard
Customer Login
Email / Phone + Password
↓
Authenticate
↓
Valid User?
↙ ↘
YES NO
↓ ↓
Dashboard Error

VEHICLE MANAGEMENT
Customer can add multiple vehicles.
Vehicle fields
Vehicle ID
Customer ID
Make
Model
Year
Registration Number
VIN, if required
Fuel Type
Current/Odometer Reading
Primary Vehicle
Vehicle Image
Flow
Customer
↓
My Vehicles
↓
Add Vehicle
↓
Vehicle Details
↓
Save
↓
Vehicle linked to Customer

Customer booking
Select Service
↓
Select / Add Vehicle
↓
Select Date
↓
Fetch Available Time Slots
↓
Select Time
↓
Enter / Confirm Customer Details
↓
Review Booking
↓
Confirm Appointment
↓
Appointment Created
↓
Confirmation Notification

APPOINTMENT MANAGEMENT — ADMIN
Admin can:
View all appointments
Filter by date
Filter by status
Search customer
Search vehicle
View appointment details
Confirm appointment
Reschedule
Cancel
Mark In Progress
Mark Completed
Add service notes
Generate invoice
Example
PENDING
↓
CONFIRMED
↓
IN_PROGRESS
↓
COMPLETED
↓
INVOICE GENERATED
↓
PAYMENT RECORDED
↓
PAID

Invoice flow
Service Completed
↓
Invoice Generated
↓
Invoice Status = OUTSTANDING
↓
Customer Pays
↓
Admin Records Payment
↓
Invoice Status = PAID
Invoice statuses
OUTSTANDING
PAID
CANCELLED
Customer can:
View invoice
Download invoice

PAYMENT / TRANSACTION SYSTEM
No online payment gateway is required at this stage.
Payment will be recorded manually by Admin.
Payment methods
Backend should keep payment method configurable, for example:
Cash
EFTPOS
Bank Transfer
Other
Flow
Invoice
↓
Payment Received
↓
Admin → Record Payment
↓
Payment Method
↓
Amount
↓
Transaction Created
↓
Invoice = PAID

Customer → Invoices & Payments
Should show:
Invoice Number
Service
Date
Amount
Status
Actions

REVIEWS
Only customers who have completed a service should be allowed to submit a review.
Flow
Appointment Completed
↓
Customer eligible for review
↓
Customer submits
↓
Rating 1–5
Review Text
↓
Review Status = PENDING
↓
Admin Reviews
↓
APPROVED / REJECTED
Public website should only display approved reviews.

Customer notifications
Examples:
Appointment Booked
Appointment Confirmed
Appointment Rescheduled
Appointment Cancelled
Service Started
Service Completed
Invoice Generated
Payment Recorded
New Offer
Review Reminder

IMPORTANT DATA RELATIONSHIP
The core database relationship should essentially be:
CUSTOMER
│
├── VEHICLES
│ │
│ └── SERVICE HISTORY
│
├── APPOINTMENTS
│ │
│ ├── SERVICE
│ └── VEHICLE
│
├── INVOICES
│ │
│ └── TRANSACTIONS
│
├── REVIEWS
│
├── OFFERS
│
└── NOTIFICATIONS

CUSTOMER
↓
Register / Login
↓
Add Vehicle
↓
Select Service
↓
Select Date & Available Slot
↓
Book Appointment
↓
Admin Confirms
↓
Customer Gets Notification
↓
Service Starts
↓
Service Completed
↓
Admin Generates Invoice
↓
Invoice = OUTSTANDING
↓
Customer Pays at Workshop
↓
Admin Records Payment
↓
Transaction Created
↓
Invoice = PAID
↓
Customer Can View / Download Invoice
↓
Customer Can Leave Review
↓
Review Goes to Admin
↓
Admin Approves
↓
Review Appears on Website

Frontend is already prepared. Backend should now provide secure authentication, database-driven customer/admin modules, appointment and slot management, service lifecycle, invoice & manual payment tracking, notifications, reviews, offers and reporting APIs while maintaining proper role-based access control and scalable relationships between customers, vehicles, appointments, services, invoices and transactions.
