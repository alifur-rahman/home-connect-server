import { SortOrder } from "mongoose";
import { IContact } from "./contact.interface";
import { Contact } from "./contact.model";

const createContact = async (payload: Partial<IContact>): Promise<IContact> => {
  const result = await Contact.create(payload);
  return result;
};

const getAllContacts = async (query: Record<string, unknown>) => {
  const { searchTerm, type, status, sort, page = 1, limit = 10 } = query;

  const filter: Record<string, unknown> = {};

  if (searchTerm) {
    const searchRegex = new RegExp(searchTerm as string, "i");
    filter.$or = [
      { fullName: searchRegex },
      { email: searchRegex },
      { message: searchRegex },
      { propertyId: searchRegex },
    ];
  }

  if (type && type !== "all") {
    filter.type = type;
  }

  if (status && status !== "all") {
    filter.status = status;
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

  const result = await Contact.find(filter)
    .sort(sortConditions)
    .skip(skip)
    .limit(limitNumber);

  const total = await Contact.countDocuments(filter);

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

const updateContactStatus = async (id: string, status: string) => {
  const result = await Contact.findByIdAndUpdate(
    id,
    { status },
    { new: true }
  );
  return result;
};

const deleteContact = async (id: string) => {
  const result = await Contact.findByIdAndDelete(id);
  return result;
};

export const ContactService = {
  createContact,
  getAllContacts,
  updateContactStatus,
  deleteContact,
};
