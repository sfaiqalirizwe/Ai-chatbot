import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { listChats, createChat, getChat, sendMessage, deleteChat } from "../controllers/chatController.js";

const router = Router();
router.use(protect);
router.get("/", listChats);
router.post("/", createChat);
router.get("/:id", getChat);
router.post("/:id/messages", sendMessage);
router.delete("/:id", deleteChat);
export default router;
