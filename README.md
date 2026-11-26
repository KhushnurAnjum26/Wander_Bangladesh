# Wander Bangladesh

**A MERN Stack Tourism and Travel Management Platform**

Wander Bangladesh is a full-stack web application designed to make exploring Bangladesh easier by connecting travelers with travel agencies and providing a centralized platform for discovering destinations, managing travel services, and handling booking-related activities.

The platform focuses on improving the travel experience through destination discovery, agency management, role-based access, and administrative controls.

## Live Demo

**Website:** https://wander-bangladesh-chi.vercel.app/

**Repository:** https://github.com/KhushnurAnjum26/Wander_Bangladesh

## Key Features

### Traveler Features
- Explore tourist destinations across different divisions of Bangladesh.
- Browse destination information and available travel services.
- Register and log in as a traveler.
- Access a personalized user experience.

### Travel Agency Features
- Register and manage agency accounts.
- Access agency-specific dashboard functionality.
- Manage travel-related services and booking activities.

### Admin Dashboard
- Monitor platform statistics and activities.
- Manage registered users and travel agencies.
- Review and approve agency registrations.
- Block or unblock accounts when necessary.

### Additional Functionality
- Role-based authentication and authorization.
- RESTful API integration between frontend and backend.
- Database-driven application architecture.
- Payment integration using SSLCommerz.
- AI-based restaurant recommendation functionality.

## Technology Stack

**Frontend:** React.js, JavaScript, HTML5, CSS3

**Backend:** Node.js, Express.js

**Database:** MongoDB, Mongoose

**Authentication:** JSON Web Tokens (JWT)

**Payment Integration:** SSLCommerz

**Development Tools:** Git, GitHub, Postman, Vercel

## Project Structure

```text
Wander_Bangladesh/
│
├── FrontEnd/
│   └── React application
│
├── BackEnd/
│   └── Express.js server and API
│
├── package.json
└── README.md
```

## My Contributions

As a member of the development team, I contributed to both frontend and backend development.

- Designed and developed destination-filtering interfaces for exploring different divisions of Bangladesh.
- Implemented destination pages for Barishal and Mymensingh.
- Worked on traveler and travel agency authentication interfaces and workflows.
- Developed the admin login, registration, and dashboard interfaces.
- Contributed to backend API integration and role-based access functionality.
- Collaborated with team members using Git and GitHub.

## Installation and Setup

### Prerequisites
- Node.js and npm
- MongoDB
- Git

### Clone the Repository

```bash
git clone https://github.com/KhushnurAnjum26/Wander_Bangladesh.git
cd Wander_Bangladesh
```

### Backend Setup

```bash
cd BackEnd
npm install
```

Create a `.env` file and configure the required environment variables, including the database connection string, JWT secret, and payment gateway credentials.

Start the backend development server:

```bash
npm run dev
```

### Frontend Setup

Open another terminal:

```bash
cd FrontEnd
npm install
npm run dev
```

The frontend will run at the local development URL provided by Vite.

## Learning Outcomes

This project provided practical experience in full-stack application development, including React component architecture, REST API development, MongoDB integration, authentication, role-based authorization, collaborative Git workflows, and deployment.

## Acknowledgements

Developed as a collaborative MERN Stack project with contributions from the project team.
