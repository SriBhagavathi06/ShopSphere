# ShopSphere – Role-Based E-Commerce Platform

ShopSphere is a full-stack e-commerce application developed using the MERN stack. It has three roles: Admin, Sales Person and Customer, with different access permissions for each role.

Customers can browse products, add items to their cart and wishlist, and make payments using Razorpay. Admins can manage products, users and orders, while Sales Persons can manage their own products and view related orders.

## Technologies Used

- **Frontend:** React.js, Vite, React Router
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas
- **Authentication:** JWT and bcrypt
- **Image Upload:** Cloudinary
- **Payment Gateway:** Razorpay (Test Mode)
- **Deployment:** Vercel and Render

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

## Feature Implementation Summary

| Feature            | Implementation                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Authentication     | JWT-based authentication with bcrypt password hashing.                                                                                     |
| Role-Based Access  | Admin manages the platform, Sales Person manages their own products, and Customers browse and purchase products.                           |
| Product Management | Product creation, viewing, updating and deletion with ownership validation and Cloudinary image uploads.                                   |
| Search and Filters | Customers can search products and filter or sort the available products.                                                                   |
| Wishlist           | Customers can add and remove products from their wishlist.                                                                                 |
| Cart               | Customers can add products, update quantities and remove items from the cart.                                                              |
| Orders             | Customers can place orders and view their order history. Admin and Sales Person have access to their respective order management features. |
| Payment            | Razorpay test payment integration with backend signature verification.                                                                     |
| Deployment         | Frontend deployed on Vercel and backend deployed on Render.                                                                                |

## Project Structure

```text
ShopSphere/
├── backend/
├── frontend/
└── render.yaml
```

## Run Locally

**1. Clone the Repository**

```bash
git clone https://github.com/SriBhagavathi06/ShopSphere.git
cd ShopSphere
```

**2. Backend Setup**

```bash
cd backend
npm install
npm run dev
```

**3. Frontend Setup**

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Configure the required environment variables in the `.env` files before starting the application.

## Environment Variables

Create a `.env` file inside the backend folder using the following variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

Use the exact variable names configured in your application. Do not commit actual secret values to GitHub.

## Demo Credentials

| Role         | Email             | Password  |
| ------------ | ----------------- | --------- |
| Admin        | admin@example.com | Admin@123 |
| Sales Person | sales@example.com | Sales@123 |
| Customer     | user@example.com  | User@123  |

_Demo accounts are available when sample data seeding is enabled._

## Payment Testing

Razorpay test mode is used for payment testing.

- **Card:** 4111 1111 1111 1111
- **Expiry:** Any future date
- **CVV:** Any valid CVV
- **OTP:** 1234

_Test mode is used; real payments are not enabled._

## Application Screenshots

Add screenshots of the application in a folder named `screenshots` in the project root.

**Home Page**

![ShopSphere Home Page](screenshots/homepage.png)

**Wish List**

![ShopSphere Wish List](screenshots/wishlist.png)

**Add to Cart**

![ShopSphere Add to Cart](screenshots/addtocart.png)

## Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Image Storage:** Cloudinary

The project is connected to GitHub for version control and automatic deployment.

## Live Links

- **Frontend:** https://shop-sphere-delta-one.vercel.app/
- **Backend:** https://shopsphere-hz0s.onrender.com

## GitHub Repository

https://github.com/SriBhagavathi06/ShopSphere
