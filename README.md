# Product Browser

Product Browser is a high-performance, cursor-paginated product catalog web application built with **Node.js/Express** and **MongoDB**. It features a modern, dark-mode glassmorphic user interface that displays a large dataset (200,000+ items) and demonstrates how **cursor-based pagination** avoids database pagination duplication issues caused by background data insertions (data drift).

---

## Features

- **Cursor-Based Pagination**: Employs keyset pagination (`created_at` and `_id` compound keys) for stable, drift-free pagination.
- **Insert Simulator**: Simulates background data writes to demonstrate cursor stability versus traditional `OFFSET` duplicates.
- **Pagination Debugger**: Shows Base64 serialized cursors, query execution latency, and current pages.
- **Filtering & Performance**: Deterministic indexing for fast categories search and retrieval on large collections.
- **Vibrant Dark-Theme UI**: Visualized using custom glassmorphism styling, responsive layout, and an interactive dashboard.

---

## Tech Stack

- **Frontend**: Vanilla HTML5, Vanilla CSS3 (Custom Variables, Flexbox/Grid), and ES6 JavaScript
- **Backend**: Node.js, Express.js, CORS
- **Database**: MongoDB (using compound indexing)

---

## Project Structure

```
├── public/                 # Frontend assets
│   ├── index.html          # Dashboard HTML skeleton
│   ├── style.css           # Glassmorphism/Dark mode styles
│   └── app.js              # State management and API communications
├── .env                    # Environment variables (DB URI, port)
├── package.json            # Node.js dependencies & scripts
├── seed.js                 # Seeding script for 200,000 mock items
└── server.js               # Node.js backend server
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [MongoDB](https://www.mongodb.com/) running locally or in a remote cluster

### Installation

1. Clone or navigate to the directory:
   ```bash
   cd "CodeVector Project"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Setup environment variables:
   Create a `.env` file in the root directory (or edit the existing one):
   ```env
   MONGO_URI=mongodb://localhost:27017/codevector
   PORT=3001
   ```

### 1. Seeding the Database

To insert the 200,000 sample products with compound database indexes, run:
```bash
npm run seed
```

### 2. Running the Application

Start the server:
```bash
npm start
```
The server will start, and the application will be accessible at [http://localhost:3001](http://localhost:3001).

---

## Pagination Architecture

Traditional pagination uses `LIMIT` and `OFFSET`. If a new item is added to the collection while a user is paginating, the existing items shift down, leading to the same product appearing again on the next page.

This project implements **Cursor Pagination**:
1. It queries products sorted by `created_at` and `_id` (newest first).
2. The server generates a unique **Base64-encoded cursor** for the next page, mapping to the keys of the last retrieved product:
   `{ created_at: Date, id: ObjectId }`
3. Subsequent requests pass this cursor value, querying only products older than the cursor:
   `(created_at < cursor.created_at) OR (created_at == cursor.created_at AND _id < cursor.id)`
4. This ensures that live database writes do not affect the paginated sequences.
