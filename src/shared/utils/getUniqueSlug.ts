import { Model } from "mongoose";


export const getUniqueSlug = async (
  model: Model<any>,
  str: string,
  id?: string,
): Promise<string> => {
  
  const baseSlug = str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") 
    .replace(/[\s_-]+/g, "-") 
    .replace(/^-+|-+$/g, ""); 

  let slug = baseSlug;
  let counter = 1;

  
  
  while (true) {
    const existing = await model.findOne({ slug });

    if (!existing) {
      
      return slug;
    }

    
    if (id && existing._id.toString() === id.toString()) {
      return slug;
    }

    
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
};
