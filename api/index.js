import express from "express";
import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";

const app = express();
app.use(express.json());

let homeworks = [
  { id: 1, title: "ทำแบบฝึกหัดคณิตศาสตร์" },
  { id: 2, title: "อ่านหนังสือภาษาไทย" },
  { id: 3, title: "ส่งรายงานวิทยาศาสตร์" }
];
let nextId = 4;

app.get("/api/homeworks", (req, res) => {
  res.json(homeworks);
});

app.post("/api/homeworks", (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  if (!title) return res.status(400).json({ error: "title is required" });
  const homework = { id: nextId++, title };
  homeworks.push(homework);
  res.status(201).json(homework);
});

app.put("/api/homeworks/:id", (req, res) => {
  const homework = homeworks.find((item) => item.id === Number(req.params.id));
  if (!homework) return res.status(404).json({ error: "not found" });
  if (typeof req.body.title === "string") {
    const title = req.body.title.trim();
    if (!title) return res.status(400).json({ error: "title is required" });
    homework.title = title;
  }
  res.json(homework);
});

app.delete("/api/homeworks/:id", (req, res) => {
  const index = homeworks.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "not found" });
  homeworks.splice(index, 1);
  res.status(204).end();
});

const items = [
  { id: 1, title: "เขียนเรียงความภาษาอังกฤษ", done: false },
  { id: 2, title: "ทำโครงงานสังคมศึกษา", done: false },
  { id: 3, title: "ฝึกพิมพ์ดีดคอมพิวเตอร์", done: false }
];
let nextItemId = 4;

app.get("/api/items", (req, res) => {
  res.json(items);
});

app.post("/api/items", (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  if (!title) return res.status(400).json({ error: "title is required" });
  const item = { id: nextItemId++, title, done: false };
  items.push(item);
  res.status(201).json(item);
});

app.put("/api/items/:id", (req, res) => {
  const item = items.find((item) => item.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "not found" });
  if (typeof req.body.title === "string") {
    const title = req.body.title.trim();
    if (!title) return res.status(400).json({ error: "title is required" });
    item.title = title;
  }
  if (typeof req.body.done === "boolean") item.done = req.body.done;
  res.json(item);
});

app.delete("/api/items/:id", (req, res) => {
  const index = items.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "not found" });
  items.splice(index, 1);
  res.status(204).end();
});

createServer(app).listen(8080);
export default httpServerHandler({ port: 8080 });
