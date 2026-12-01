import mongoose from "mongoose";
import { ParsedQs } from "qs";

export class QueryFeatures<T> {
  public query: mongoose.Query<T[], T>;
  private queryString: ParsedQs;

  constructor(query: mongoose.Query<T[], T>, queryString: ParsedQs) {
    this.query = query;
    this.queryString = queryString;
  }

  public filter(): this {
    const queryObj = { ...this.queryString };
    const excludedFields = ["page", "sort", "limit", "fields", "search", "sortBy", "sortOrder"];
    excludedFields.forEach((el) => delete queryObj[el]);

    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, (match) => `$${match}`);

    this.query = this.query.find(JSON.parse(queryStr));
    return this;
  }

  public sort(): this {
    
    const sortBy = this.queryString.sortBy as string;
    const sortOrder = this.queryString.sortOrder as string;

    if (sortBy) {
      
      if (sortBy === "score" || sortBy === "popularity") {
        const order = sortOrder === "asc" ? 1 : -1;
        this.query = this.query.sort({ score: order, createdAt: -1 });
        return this;
      }

      
      const order = sortOrder === "asc" ? 1 : -1;
      const sortObj: Record<string, 1 | -1> = {};
      sortObj[sortBy] = order;
      
      if (sortBy !== "createdAt") {
        sortObj.createdAt = -1;
      }
      this.query = this.query.sort(sortObj);
      return this;
    }

    
    if (this.queryString.sort) {
      let sortBy = this.queryString.sort as string;

      
      if (sortBy === "popularity" || sortBy === "-popularity" || sortBy === "score" || sortBy === "-score") {
        const order = sortBy.startsWith("-") ? -1 : 1;
        this.query = this.query.sort({ score: order, createdAt: -1 });
        return this;
      }

      
      if (sortBy === "score:asc" || sortBy === "score:desc") {
        const order = sortBy.includes(":desc") ? -1 : 1;
        this.query = this.query.sort({ score: order, createdAt: -1 });
        return this;
      }

      sortBy = sortBy.split(",").join(" ");
      this.query = this.query.sort(sortBy);
    } else {
      
      
      this.query = this.query.sort({ score: -1, createdAt: -1 });
    }
    return this;
  }

  public limitFields(): this {
    if (this.queryString.fields) {
      const fields = (this.queryString.fields as string).split(",").join(" ");
      this.query = this.query.select(fields);
    } else {
      this.query = this.query.select("-__v");
    }
    return this;
  }

  public paginate(): this {
    const page = parseInt(this.queryString.page as string, 10) || 1;
    const limit = parseInt(this.queryString.limit as string, 10) || 12;
    const skip = (page - 1) * limit;

    this.query = this.query.skip(skip).limit(limit);
    return this;
  }
}
