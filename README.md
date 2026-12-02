# ShopSphere – Role-Based E-Commerce Platform

ShopSphere is a full-stack e-commerce application developed using the MERN stack. It has three roles: Admin, Sales Person and Customer, with different access permissions for each role.

Customers can browse products, add items to their cart and wishlist, and make payments using Razorpay. Admins can manage products, users and orders, while Sales Persons can manage their own products and view related orders.

## Technologies Used

- **Frontend:** React.js, Vite, React Router
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JWT and bcrypt
- **Image Upload:** Cloudinary
- **Payment Gateway:** Razorpay (Test Mode)

## Key Features

- User registration and login.
- Role-based access for Admin, Sales Person and Customer.
- Product management with image uploads.
- Product search, filters and sorting.
- Shopping cart and wishlist.
- Online payment using Razorpay test mode.
- Order management and order history.
- Separate dashboards for Admin and Sales Person.
- User management by Admin.

## Project Structure

```text
ShopSphere/
├── backend/
├── frontend/
└── render.yaml
```

## Run Locally

**Backend:**

```bash
cd backend
npm install
npm run dev
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Configure the required environment variables in the `.env` files before starting the application.

## Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Image Storage:** Cloudinary

The project is connected to GitHub for version control and automatic deployment.

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@123 |
| Sales Person | sales@example.com | Sales@123 |
| Customer | user@example.com | User@123 |

*Demo accounts are available when sample data seeding is enabled.*

## Payment Testing

Razorpay test mode is used for payment testing.

- Card: 4111 1111 1111 1111
- Expiry: Any future date
- CVV: Any valid CVV
- OTP: 1234

## Live Links

- **Frontend:** https://shop-sphere-delta-one.vercel.app/
- **Backend:** https://shopsphere-hz0s.onrender.com
