# SaiFind

### Lost doesn't mean gone forever.

**Find what matters. Return what belongs.**

SaiFind is a full-stack campus lost and found platform developed for Sai University. It connects students and campus members through a centralized platform for reporting, discovering and recovering lost belongings.

## Project Overview

Traditional lost and found systems often depend on informal messages and word-of-mouth communication. SaiFind provides a digital solution that simplifies item discovery and ownership verification.

## Features

- User registration and login
- JWT-based authentication
- Password hashing
- Lost and found item reporting
- Image uploading and processing
- Search and category filters
- Campus location filtering
- Item details and ownership claims
- Claim approval and rejection
- Personal activity management
- Reunited item statistics
- Dark and light modes
- Responsive user interface

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, bcryptjs |
| Image Upload | Multer |
| Image Processing | Jimp |
| Version Control | Git and GitHub |

## System Architecture

```text
User Interface
      |
      v
Express REST API
      |
      v
Authentication and Business Logic
      |
      v
MongoDB Atlas Database
```

## Installation

Clone the repository:

```bash
git clone https://github.com/GuruVignesh-1818/SaiFind.git
cd SaiFind
npm install
```

Create a `.env` file using `.env.example` as a reference.

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
```

Start the server:

```bash
node server.js
```

Open the application at:

```text
http://localhost:3000
```

## How It Works

1. Register or sign in.
2. Report a lost or found item.
3. Explore available listings.
4. Submit proof of ownership.
5. The reporter reviews the claim.
6. Approved items can be marked as returned.

## Developer

**Guru Vignesh Koduru**

B.Tech — Computer Science and Engineering

Sai University

Web Technology Project — 2026

## Project Vision

To create a more connected, responsible and collaborative campus community through technology.

**SaiFind — Lost. Found. Reunited.**