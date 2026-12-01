import { IContent, IUpdateContentRequest } from "./content.interface";
import { Content } from "./content.model";

const createContent = async (payload: IContent): Promise<IContent> => {
  const result = await Content.create(payload);
  return result;
};

const getContentBySlug = async (slug: string): Promise<IContent | null> => {
  const result = await Content.findOne({ slug });
  return result;
};

const updateContent = async (
  slug: string,
  payload: IUpdateContentRequest,
  userId: string
): Promise<IContent | null> => {
  const result = await Content.findOneAndUpdate(
    { slug },
    { ...payload, updatedBy: userId },
    { new: true }
  );
  return result;
};

export const ContentService = {
  createContent,
  getContentBySlug,
  updateContent,
};
