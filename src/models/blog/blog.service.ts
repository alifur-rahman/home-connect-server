
import { SortOrder } from "mongoose";
import { IBlog } from "./blog.interface";
import { Blog } from "./blog.model";

const generateSlug = (title: string) => {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
};

const createBlog = async (payload: Partial<IBlog>) => {
  if (payload.title && !payload.slug) {
    let slug = generateSlug(payload.title);
    
    const existing = await Blog.findOne({ slug });
    if (existing) {
      slug = `${slug}-${Date.now()}`;
    }
    payload.slug = slug;
  }

  if (payload.isPublished && !payload.publishedAt) {
    payload.publishedAt = new Date();
  }

  const result = await Blog.create(payload);
  return result;
};

const getAllBlogs = async (query: Record<string, unknown>) => {
  const { searchTerm, category, isPublished, sort, page = 1, limit = 10 } = query;

  const filter: Record<string, unknown> = {};

  if (searchTerm) {
    const searchRegex = new RegExp(searchTerm as string, "i");
    filter.$or = [
      { title: searchRegex },
      { content: searchRegex },
    ];
  }

  if (category && category !== "all") {
    filter.category = category;
  }

  
  if (isPublished !== undefined) {
    filter.isPublished = isPublished === "true";
  }

  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  const sortConditions: { [key: string]: SortOrder } = {};
  if (sort) {
    const sortField = (sort as string).replace("-", "");
    const sortOrder = (sort as string).startsWith("-") ? -1 : 1;
    sortConditions[sortField] = sortOrder as SortOrder;
  } else {
    sortConditions.createdAt = -1;
  }

  const result = await Blog.find(filter)
    .populate("author", "name email profileImage role")
    .sort(sortConditions)
    .skip(skip)
    .limit(limitNumber);

  const total = await Blog.countDocuments(filter);

  return {
    meta: {
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPage: Math.ceil(total / limitNumber),
    },
    data: result,
  };
};

const getBlogBySlug = async (slug: string) => {
  const result = await Blog.findOne({ slug }).populate("author", "name email profileImage role");
  if (result) {
    
    result.views += 1;
    await result.save();
  }
  return result;
};

const getBlogById = async (id: string) => {
  const result = await Blog.findById(id).populate("author", "name email profileImage role");
  return result;
};

const updateBlog = async (id: string, payload: Partial<IBlog>) => {
  if (payload.title && !payload.slug) {
    
    
  }

  if (payload.isPublished === true) {
    const current = await Blog.findById(id);
    if (current && !current.publishedAt) {
      payload.publishedAt = new Date();
    }
  }

  const result = await Blog.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).populate("author", "name email profileImage role");
  return result;
};

const deleteBlog = async (id: string) => {
  const result = await Blog.findByIdAndDelete(id);
  return result;
};

export const BlogService = {
  createBlog,
  getAllBlogs,
  getBlogBySlug,
  getBlogById,
  updateBlog,
  deleteBlog,
};
