# Nexa AI — Full-Stack AI Chatbot

A basic AI chatbot with a polished responsive UI, signup/login, JWT authentication,
MongoDB chat history, and Groq API integration.

## Requirements
- Node.js 20+
- MongoDB local instance or MongoDB Atlas
- Groq API key

## 1. Backend setup
```bash
cd backend
copy .env.example .env
npm install
```
Edit `backend/.env`:
- `MONGODB_URI`: your MongoDB connection string
- `JWT_SECRET`: a long random secret
- `GROQ_API_KEY`: your Groq API key

Start backend:
```bash
npm run dev
```
Backend runs at `http://localhost:5000`.

## 2. Frontend setup
Open a second terminal:
```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```
Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## API routes
- `POST /api/auth/signup` — create account
- `POST /api/auth/login` — login
- `GET /api/auth/me` — current user (JWT)
- `GET /api/chats` — list user's chats (JWT)
- `POST /api/chats` — create chat (JWT)
- `GET /api/chats/:id` — get messages (JWT)
- `POST /api/chats/:id/messages` — send message and receive AI response (JWT)
- `DELETE /api/chats/:id` — delete chat (JWT)

## Notes
- Never put your Groq API key in frontend code or commit your `.env` file.
- This is a starter project. Before public production use, add rate limiting,
  email verification, password reset, stronger abuse controls, and deployment secrets.
- The app stores the JWT in localStorage for this simple starter. For a production
  app, consider secure, HttpOnly cookies and a suitable CSRF strategy.
