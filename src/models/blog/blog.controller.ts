
import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { BlogService } from "./blog.service";

const createBlog = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await BlogService.createBlog({ ...req.body, author: user.userId });
  sendResponse(res, StatusCodes.CREATED, "Blog created successfully", result);
});

const getPublicBlogs = catchAsync(async (req: Request, res: Response) => {
  const result = await BlogService.getAllBlogs({ ...req.query, isPublished: "true" });
  sendResponse(res, StatusCodes.OK, "Blogs retrieved successfully", result);
});

const getAdminBlogs = catchAsync(async (req: Request, res: Response) => {
  const result = await BlogService.getAllBlogs(req.query);
  sendResponse(res, StatusCodes.OK, "All blogs retrieved successfully", result);
});

const getBlogBySlug = catchAsync(async (req: Request, res: Response) => {
  const { slug } = req.params;
  const result = await BlogService.getBlogBySlug(slug);
  sendResponse(res, StatusCodes.OK, "Blog retrieved successfully", result);
});

const getBlogById = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await BlogService.getBlogById(id);
  sendResponse(res, StatusCodes.OK, "Blog retrieved successfully", result);
});

const updateBlog = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await BlogService.updateBlog(id, req.body);
  sendResponse(res, StatusCodes.OK, "Blog updated successfully", result);
});

const deleteBlog = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await BlogService.deleteBlog(id);
  sendResponse(res, StatusCodes.OK, "Blog deleted successfully", result);
});

export const BlogController = {
  createBlog,
  getPublicBlogs,
  getAdminBlogs,
  getBlogBySlug,
  getBlogById,
  updateBlog,
  deleteBlog,
};
