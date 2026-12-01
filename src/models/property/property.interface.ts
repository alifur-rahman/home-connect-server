import { Document, Types } from "mongoose";


export interface IVerificationDocument {
  url: string;
  type: "ownership" | "identity" | "utility_bill" | "other";
  uploadedAt: Date;
}


export type VerificationStatusType =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected";


export interface IPropertyBase extends Document {

  title: string;
  slug: string;
  description: string;
  listingType: "rent" | "sale";
  propertyType:
  | "apartment"
  | "house"
  | "condo"
  | "villa"
  | "townhouse"
  | "studio"
  | "land"
  | "commercial";


  address: string;
  city: string;
  neighborhood: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  zipCode?: string;
  location: {
    type: "Point";
    coordinates: number[];
  };


  bedrooms: number;
  bathrooms: number;
  areaSize: number;
  areaUnit: "sqft" | "sqm" | "acres" | "hectares";
  yearBuilt?: number;
  lotSize?: number;
  lotUnit?: "sqft" | "sqm" | "acres" | "hectares";


  amenities: string[];
  images?: string[];
  videos?: string[];
  floorPlans?: string[];


  status: "Available" | "Pending" | "Sold" | "Rented";
  featured: boolean;
  isVerified: boolean;
  tags: string[];


  verificationStatus: VerificationStatusType;
  verificationNotes?: string;
  verificationDate?: Date;
  verifiedBy?: Types.ObjectId;
  documents: IVerificationDocument[];


  ownerId: Types.ObjectId;
  agent?: Types.ObjectId;
  stripeProductId?: string;
  managementCompany?: string;

  agreementPolicy?: {
    terms?: string;
    documentUrl?: string;
  };


  views: number;
  savedBy: Types.ObjectId[];


  isDeleted: boolean;
  deletedAt?: Date;
  deletedBy?: Types.ObjectId;
  deleteReason?: string;


  createdAt: Date;
  updatedAt: Date;
  lastRefreshed: Date;
}


export interface IRentalSpecific {

  pricePerMonth: number;
  currency: string;
  securityDeposit?: number;
  utilityDeposit?: number;
  maintenanceFee?: number;


  minimumStay: number;
  maximumStay?: number;
  availableFrom: Date;
  leaseDuration?: number;
  isFurnished: boolean;
  utilitiesIncluded: string[];
  petPolicy: "allowed" | "not-allowed" | "case-by-case";
  smokingPolicy: "allowed" | "not-allowed";


  isAvailable: boolean;
  lastRented?: Date;
}


export interface ISaleSpecific {

  totalPrice: number;
  currency: string;
  originalPrice?: number;
  priceNegotiable: boolean;
  mortgageAvailable: boolean;


  propertyCondition:
  | "excellent"
  | "good"
  | "needs-renovation"
  | "new-construction";
  ownershipType: "freehold" | "leasehold" | "condominium";
  hoaFee?: number;
  hoaFrequency?: "monthly" | "quarterly" | "yearly";
  taxAmount?: number;
  taxYear?: number;


  timeOnMarket: number;
  openHouseDates?: Date[];
  offerDeadline?: Date;
}


export type IProperty =
  | ((IPropertyBase & {
    listingType: "rent";
  }) &
    IRentalSpecific)
  | ((IPropertyBase & {
    listingType: "sale";
  }) &
    ISaleSpecific);


export interface ICreatePropertyBaseRequest {
  title: string;
  description: string;
  propertyType:
  | "apartment"
  | "house"
  | "condo"
  | "villa"
  | "townhouse"
  | "studio"
  | "land"
  | "commercial";
  address: string;
  city: string;
  neighborhood: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  zipCode?: string;
  bedrooms: number;
  bathrooms: number;
  areaSize: number;
  areaUnit: "sqft" | "sqm" | "acres" | "hectares";
  yearBuilt?: number;
  lotSize?: number;
  lotUnit?: "sqft" | "sqm" | "acres" | "hectares";
  amenities: string[];
  images: string[];
  videos?: string[];
  floorPlans?: string[];
  tags?: string[];
  agent?: string;
  managementCompany?: string;
}

export interface ICreateRentalPropertyRequest
  extends ICreatePropertyBaseRequest {
  listingType: "rent";
  pricePerMonth: number;
  currency?: string;
  securityDeposit?: number;
  utilityDeposit?: number;
  maintenanceFee?: number;
  minimumStay?: number;
  maximumStay?: number;
  availableFrom: Date;
  leaseDuration?: number;
  isFurnished: boolean;
  utilitiesIncluded: string[];
  petPolicy: "allowed" | "not-allowed" | "case-by-case";
  smokingPolicy: "allowed" | "not-allowed";
}

export interface ICreateSalePropertyRequest extends ICreatePropertyBaseRequest {
  listingType: "sale";
  totalPrice: number;
  currency?: string;
  originalPrice?: number;
  priceNegotiable?: boolean;
  mortgageAvailable?: boolean;
  propertyCondition:
  | "excellent"
  | "good"
  | "needs-renovation"
  | "new-construction";
  ownershipType: "freehold" | "leasehold" | "condominium";
  hoaFee?: number;
  hoaFrequency?: "monthly" | "quarterly" | "yearly";
  taxAmount?: number;
  taxYear?: number;
  openHouseDates?: Date[];
  offerDeadline?: Date;
}

export type ICreatePropertyRequest =
  | ICreateRentalPropertyRequest
  | ICreateSalePropertyRequest;


export interface IUpdatePropertyBaseRequest {
  title?: string;
  description?: string;
  status?: "Available" | "Pending" | "Sold" | "Rented";
  images?: string[];
  amenities?: string[];
  tags?: string[];
  featured?: boolean;
}

export interface IUpdateRentalPropertyRequest
  extends IUpdatePropertyBaseRequest {
  pricePerMonth?: number;
  securityDeposit?: number;
  isAvailable?: boolean;
  availableFrom?: Date;
  minimumStay?: number;
  isFurnished?: boolean;
  utilitiesIncluded?: string[];
}

export interface IUpdateSalePropertyRequest extends IUpdatePropertyBaseRequest {
  totalPrice?: number;
  originalPrice?: number;
  priceNegotiable?: boolean;
  propertyCondition?:
  | "excellent"
  | "good"
  | "needs-renovation"
  | "new-construction";
  hoaFee?: number;
}

export type IUpdatePropertyRequest =
  | IUpdateRentalPropertyRequest
  | IUpdateSalePropertyRequest;


export interface IPropertyFiltersBase {
  propertyType?: string;
  bedrooms?: number | { min?: number; max?: number };
  bathrooms?: number | { min?: number; max?: number };
  city?: string;
  neighborhood?: string;
  state?: string;
  amenities?: string[];
  featured?: boolean;
  isVerified?: boolean;
  search?: string;
  tags?: string[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
  lat?: number;
  lng?: number;
  radius?: number;
}

export interface IRentalFilters extends IPropertyFiltersBase {
  listingType: "rent";
  minRent?: number;
  maxRent?: number;
  minStay?: number;
  isFurnished?: boolean;
  petPolicy?: "allowed" | "not-allowed" | "case-by-case";
  utilitiesIncluded?: string[];
  availableFrom?: Date;
}

export interface ISaleFilters extends IPropertyFiltersBase {
  listingType: "sale";
  minPrice?: number;
  maxPrice?: number;
  propertyCondition?: string[];
  ownershipType?: string;
  priceNegotiable?: boolean;
  mortgageAvailable?: boolean;
}

export type IPropertyFilters = IRentalFilters | ISaleFilters;


export interface IPropertyResponseBase {
  id: string;
  slug: string;
  title: string;
  description: string;
  listingType: "rent" | "sale";
  propertyType: string;
  address: string;
  city: string;
  neighborhood: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  zipCode?: string;
  bedrooms: number;
  bathrooms: number;
  areaSize: number;
  areaUnit: string;
  yearBuilt?: number;
  lotSize?: number;
  lotUnit?: string;
  amenities: string[];
  images: string[];
  videos?: string[];
  floorPlans?: string[];
  status: string;
  featured: boolean;
  isVerified: boolean;
  tags: string[];
  owner: {
    id: string;
    name: string;
    email: string;
    phoneNumber?: string;
    avatar?: string;
  };
  agent?: {
    id: string;
    name: string;
    email: string;
    phoneNumber?: string;
    avatar?: string;
    company?: string;
  };
  views: number;
  createdAt: string;
  updatedAt: string;
  isNew?: boolean;
}

export interface IRentalPropertyResponse extends IPropertyResponseBase {
  listingType: "rent";
  pricePerMonth: number;
  currency: string;
  securityDeposit?: number;
  utilityDeposit?: number;
  maintenanceFee?: number;
  minimumStay: number;
  maximumStay?: number;
  availableFrom: string;
  leaseDuration?: number;
  isFurnished: boolean;
  utilitiesIncluded: string[];
  petPolicy: string;
  smokingPolicy: string;
  isAvailable: boolean;
  lastRented?: string;
}

export interface ISalePropertyResponse extends IPropertyResponseBase {
  listingType: "sale";
  totalPrice: number;
  currency: string;
  originalPrice?: number;
  priceNegotiable: boolean;
  mortgageAvailable: boolean;
  propertyCondition: string;
  ownershipType: string;
  hoaFee?: number;
  hoaFrequency?: string;
  taxAmount?: number;
  taxYear?: number;
  timeOnMarket: number;
  openHouseDates?: string[];
  offerDeadline?: string;
}

export type IPropertyResponse = IRentalPropertyResponse | ISalePropertyResponse;


export interface IPropertySearchResult {
  properties: IPropertyResponse[];
  total: number;
  page: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  filters?: {
    priceRange?: { min: number; max: number };
    bedroomRange?: { min: number; max: number };
    bathroomRange?: { min: number; max: number };
  };
}


export function isRentalProperty(
  property: IProperty,
): property is IProperty & IRentalSpecific {
  return property.listingType === "rent";
}

export function isSaleProperty(
  property: IProperty,
): property is IProperty & ISaleSpecific {
  return property.listingType === "sale";
}

export function isRentalRequest(
  request: ICreatePropertyRequest,
): request is ICreateRentalPropertyRequest {
  return request.listingType === "rent";
}

export function isSaleRequest(
  request: ICreatePropertyRequest,
): request is ICreateSalePropertyRequest {
  return request.listingType === "sale";
}


export interface IVerifyPropertyRequest {
  verificationStatus: VerificationStatusType;
  verificationNotes?: string;
}

export interface IUploadDocumentRequest {
  url: string;
  type: "ownership" | "identity" | "utility_bill" | "other";
}


export interface IPendingPropertyResponse {
  id: string;
  title: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  verificationStatus: VerificationStatusType;
  documents: IVerificationDocument[];
  createdAt: string;
}

export interface IVerificationActionResponse {
  property: IPropertyResponse;
  verificationStatus: VerificationStatusType;
  verificationNotes?: string;
  verificationDate: string;
  verifiedBy: {
    id: string;
    name: string;
  };
}
