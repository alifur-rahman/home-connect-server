
import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { BlogController } from "./blog.controller";

const router = Router();


router.get("/", BlogController.getPublicBlogs);
router.get("/:slug", BlogController.getBlogBySlug);


router.get("/admin/all", authMiddleware, BlogController.getAdminBlogs);
router.get("/admin/:id", authMiddleware, BlogController.getBlogById);
router.post("/", authMiddleware, BlogController.createBlog);
router.patch("/:id", authMiddleware, BlogController.updateBlog);
router.delete("/:id", authMiddleware, BlogController.deleteBlog);

export const blogRoutes = router;
