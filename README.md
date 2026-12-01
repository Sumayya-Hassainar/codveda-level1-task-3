# Codveda Level 1 – Task 3: Product Management Frontend

## Project Overview

This project is a responsive Product Management Dashboard developed using React.js, Vite, and Tailwind CSS.

The frontend connects to the REST API developed in Task 2 to manage product information.

## Technologies Used

- React.js
- Vite
- Tailwind CSS
- JavaScript
- Fetch API
- HTML5

## Project Structure

```text
task3-frontend/
├── index.html
├── package.json
├── vite.config.js
├── .env
├── .gitignore
└── src/
    ├── App.jsx
    ├── main.jsx
    └── index.css
```

## Features

- Product dashboard
- Display all products
- Add new products
- Edit existing products
- Delete products
- Search products
- Filter products by category
- Inventory statistics
- Stock availability status
- Responsive user interface
- Backend API integration

## Installation and Setup

1. Clone the repository.
2. Open the frontend folder in VS Code.
3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file in the frontend root folder:

```env
VITE_API_URL=http://localhost:5000/api
```

5. Start the development server:

```bash
npm run dev
```

6. Open the application in your browser:

`http://localhost:5173`

## Backend Connection

This frontend uses the REST API developed in **Task 2**.

Make sure the backend server and MongoDB database are running before using the frontend.

Backend API URL:

`http://localhost:5000/api`

## Available Operations

| Operation | Description |
|---|---|
| Create | Add a new product |
| Read | View product information |
| Update | Edit product details |
| Delete | Remove a product |
| Search | Search products by text |
| Filter | Filter products by category |

## Running Both Projects

Open two separate terminals.

**Terminal 1 – Backend**

```bash
cd task2-backend
npm run dev
```

**Terminal 2 – Frontend**

```bash
cd task3-frontend
npm run dev
```

## Author

Developed as part of the **Codveda Technologies – Level 1 Internship Task 3**.