import Groq from "groq-sdk";
import Chat from "../models/Chat.js";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const systemPrompt = {
  role: "system",
  content: "You are Nexa, a helpful, friendly AI assistant. Give clear, accurate answers. When sharing code, use Markdown code fences and explain important parts briefly. If you are unsure, say so."
};

export async function listChats(req, res) {
  const chats = await Chat.find({ userId: req.userId }).select("title updatedAt createdAt").sort({ updatedAt: -1 });
  res.json({ chats });
}

export async function createChat(req, res) {
  const chat = await Chat.create({ userId: req.userId });
  res.status(201).json({ chat });
}

export async function getChat(req, res) {
  const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
  if (!chat) return res.status(404).json({ message: "Chat not found." });
  res.json({ chat });
}

export async function sendMessage(req, res) {
  try {
    const content = req.body.message?.trim();
    if (!content) return res.status(400).json({ message: "Message cannot be empty." });
    if (content.length > 12000) return res.status(400).json({ message: "Message is too long (12,000 characters max)." });

    const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
    if (!chat) return res.status(404).json({ message: "Chat not found." });

    chat.messages.push({ role: "user", content });
    if (chat.messages.length === 1) chat.title = content.slice(0, 52) + (content.length > 52 ? "…" : "");

    const history = chat.messages.slice(-20).map(({ role, content }) => ({ role, content }));
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      messages: [systemPrompt, ...history],
      temperature: 0.7,
      max_tokens: 1200
    });

    const answer = completion.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new Error("The AI returned an empty response.");
    chat.messages.push({ role: "assistant", content: answer });
    await chat.save();
    res.json({ chat, answer });
  } catch (error) {
    console.error("AI message error:", error.message);
    res.status(502).json({ message: "Nexa could not respond right now. Check your Groq API key, model and account limits, then try again." });
  }
}

export async function deleteChat(req, res) {
  const result = await Chat.deleteOne({ _id: req.params.id, userId: req.userId });
  if (!result.deletedCount) return res.status(404).json({ message: "Chat not found." });
  res.json({ success: true });
}
