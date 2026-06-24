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

---

## Deployment to Render

You can easily host this application on **Render** as a web service.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/PiyushPatil2105/Product-Browser)

### Step 1: Set up MongoDB Atlas (Free Database)
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and sign up for a free account.
2. Create a new **Shared (Free) Cluster**.
3. Go to **Database Access** and add a user with read/write access. Record the username and password.
4. Go to **Network Access** and select **Add IP Address**. Click **Allow Access from Anywhere** (`0.0.0.0/0`) because Render's outgoing server IPs are dynamic.
5. In the **Database** dashboard, click **Connect** -> **Drivers** (Node.js) and copy the connection string.
6. Replace `<password>` in the connection string with your actual user password, and append the database name `/codevector` before the `?` character:
   `mongodb+srv://<username>:<password>@cluster0.xxxxxx.mongodb.net/codevector?retryWrites=true&w=majority`

### Step 2: Seed the Remote Database
Since Render starts with an empty database, you should seed the MongoDB Atlas instance from your local terminal:
1. Update your local `.env` file's `MONGO_URI` with the connection string obtained in Step 1.
2. Run the seeding command locally to populate 200,000 products:
   ```bash
   npm run seed
   ```
3. Once completed, you can change your `.env` back to local connection if needed.

### Step 3: Deploy to Render
1. Commit and push all changes to your GitHub repository.
2. Click the **Deploy to Render** button above, or go to [Render Dashboard](https://dashboard.render.com/) -> **New** -> **Blueprint**.
3. Connect your repository. Render will automatically read the `render.yaml` configuration.
4. When prompted, fill in the environment variable:
   - `MONGO_URI`: Your MongoDB Atlas connection URI (from Step 1).
5. Deploy the application. Once the deploy succeeds, Render will provide a live public link to your dashboard!
