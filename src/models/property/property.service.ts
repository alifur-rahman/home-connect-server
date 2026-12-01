
import { Types } from "mongoose";
import { ParsedQs } from "qs";
import { AppError } from "../../shared/utils/AppError";
import { emailService } from "../../shared/utils/email";
import { getVerificationUpdateTemplate } from "../../shared/utils/emailTemplates";
import { QueryFeatures } from "../../shared/utils/queryFeatures";
import { uploadService } from "../upload/upload.service";
import { User } from "../user/user.models";
import {
  ICreatePropertyRequest,
  IProperty,
  IPropertyFilters,
  IPropertyResponse,
  IPropertyResponseBase,
  IPropertySearchResult,
  IRentalPropertyResponse,
  ISalePropertyResponse,
  isRentalRequest,
  isSaleRequest,
} from "./property.interface";
import { Property } from "./property.model";
import { UpdatePropertyInput } from "./property.validation";

export class PropertyService {
  public async createProperty(
    userId: string,
    propertyData: ICreatePropertyRequest,
    files?: Express.Multer.File[],
    documentFiles?: Express.Multer.File[],
  ): Promise<IProperty> {
    let imageUrls: string[] = [];
    let documentObjects: { url: string; type: "ownership" | "identity" | "utility_bill" | "other"; uploadedAt: Date }[] = [];

    
    if (files && files.length > 0) {
      try {
        const uploadResults = await uploadService.uploadMultipleImages(
          files,
          "properties",
        );
        imageUrls = uploadResults.map((result) => result.url);

        if (imageUrls.length === 0) {
          throw new AppError(
            "Failed to upload images. Please ensure images are valid and try again.",
            400,
          );
        }
      } catch (uploadError) {
        if (uploadError instanceof AppError) {
          throw uploadError;
        }
        throw new AppError(
          `Image upload failed: ${(uploadError as Error).message}`,
          500,
        );
      }
    }

    
    if (documentFiles && documentFiles.length > 0) {
      try {
        const parsedFolder = "documents";
        const docResults = await uploadService.uploadMultipleImages(
          documentFiles,
          parsedFolder
        );

        documentObjects = docResults.map(result => ({
          url: result.url,
          type: "ownership", 
          uploadedAt: new Date()
        }));

      } catch (docError) {
        console.error("Document upload failed but proceeding with property creation", docError);
        
        
        throw new AppError(`Document upload failed: ${(docError as Error).message}`, 500);
      }
    }

    
    
    

    const basePropertyData = {
      ...propertyData,
      ownerId: new Types.ObjectId(userId),
      agent: propertyData.agent
        ? new Types.ObjectId(propertyData.agent)
        : undefined,
      imageUrls, 
      images: imageUrls, 
      documents: documentObjects,
      videos: propertyData.videos || [],
      floorPlans: propertyData.floorPlans || [],
      tags: propertyData.tags || [],
      status: "Available" as const,
      featured: false,
      isVerified: false,
      views: 0,
      savedBy: [],
    };

    let specificData: any;

    if (isRentalRequest(propertyData)) {
      specificData = {
        pricePerMonth: propertyData.pricePerMonth,
        currency: propertyData.currency,
        securityDeposit: propertyData.securityDeposit,
        utilityDeposit: propertyData.utilityDeposit,
        maintenanceFee: propertyData.maintenanceFee,
        minimumStay: propertyData.minimumStay,
        maximumStay: propertyData.maximumStay,
        availableFrom: new Date(propertyData.availableFrom),
        leaseDuration: propertyData.leaseDuration,
        isFurnished: propertyData.isFurnished,
        utilitiesIncluded: propertyData.utilitiesIncluded || [],
        petPolicy: propertyData.petPolicy,
        smokingPolicy: propertyData.smokingPolicy,
        isAvailable: true,
      };
    } else if (isSaleRequest(propertyData)) {
      specificData = {
        totalPrice: propertyData.totalPrice,
        currency: propertyData.currency,
        originalPrice: propertyData.originalPrice,
        priceNegotiable: propertyData.priceNegotiable,
        mortgageAvailable: propertyData.mortgageAvailable,
        propertyCondition: propertyData.propertyCondition,
        ownershipType: propertyData.ownershipType,
        hoaFee: propertyData.hoaFee,
        hoaFrequency: propertyData.hoaFrequency,
        taxAmount: propertyData.taxAmount,
        taxYear: propertyData.taxYear,
        openHouseDates:
          propertyData.openHouseDates?.map((date) => new Date(date)) || [],
        offerDeadline: propertyData.offerDeadline
          ? new Date(propertyData.offerDeadline)
          : undefined,
        timeOnMarket: 0,
      };
    } else {
      throw new AppError("Invalid listing type", 400);
    }

    const finalPropertyData = { ...basePropertyData, ...specificData };

    try {
      const newProperty = await Property.create(finalPropertyData);
      return newProperty;
    } catch (error) {
      console.error("Mongoose Create Error:", error);
      throw new AppError("Failed to create property in database", 500);
    }
  }

  
  private _isAdminOrSupport(userRole?: string): boolean {
    return userRole === "Admin" || userRole === "admin" || userRole === "support";
  }

  private _buildFilterQuery(
    filters: ParsedQs | IPropertyFilters,
    userRole?: string,
  ): Record<string, any> {
    const {
      listingType,
      propertyType,
      bedrooms,
      bathrooms,
      city,
      neighborhood,
      amenities,
      featured,
      isVerified,
      search,
      lat,
      lng,
      radius,
      ownerId,
    } = filters as any;

    
    
    
    const query: Record<string, any> = {};

    if (!this._isAdminOrSupport(userRole)) {
      
      
      query.status = "Available";
      query.verificationStatus = "approved";
    }

    if (listingType) query.listingType = listingType;
    if (propertyType) query.propertyType = propertyType;

    if (filters.listingType === "rent") {
      const rentalFilters = filters as any;
      if (rentalFilters.minRent !== undefined)
        query.pricePerMonth = { ...query.pricePerMonth, $gte: rentalFilters.minRent };
      if (rentalFilters.maxRent !== undefined)
        query.pricePerMonth = { ...query.pricePerMonth, $lte: rentalFilters.maxRent };
    } else if (filters.listingType === "sale") {
      const saleFilters = filters as any;
      if (saleFilters.minPrice !== undefined)
        query.totalPrice = { ...query.totalPrice, $gte: saleFilters.minPrice };
      if (saleFilters.maxPrice !== undefined)
        query.totalPrice = { ...query.totalPrice, $lte: saleFilters.maxPrice };
    }

    if (bedrooms !== undefined) {
      if (typeof bedrooms === "object") {
        if (bedrooms.min !== undefined)
          query.bedrooms = { ...query.bedrooms, $gte: bedrooms.min };
        if (bedrooms.max !== undefined)
          query.bedrooms = { ...query.bedrooms, $lte: bedrooms.max };
      } else {
        query.bedrooms = { $gte: bedrooms };
      }
    }

    if (bathrooms !== undefined) {
      if (typeof bathrooms === "object") {
        if (bathrooms.min !== undefined)
          query.bathrooms = { ...query.bathrooms, $gte: bathrooms.min };
        if (bathrooms.max !== undefined)
          query.bathrooms = { ...query.bathrooms, $lte: bathrooms.max };
      } else {
        query.bathrooms = { $gte: bathrooms };
      }
    }

    if (city) query.city = new RegExp(city, "i");
    if (neighborhood) query.neighborhood = new RegExp(neighborhood, "i");
    if (amenities && amenities.length > 0) {
      query.amenities = { $all: amenities };
    }
    if (featured !== undefined) query.featured = featured;
    if (isVerified !== undefined) query.isVerified = isVerified;

    
    if (userRole !== "admin") {
      query.isDeleted = { $ne: true };
    }

    if (ownerId) {
      query.ownerId = new Types.ObjectId(ownerId);
    }

    if (listingType === "rent") {
      if ((filters as any).minStay)
        query.minimumStay = { $gte: (filters as any).minStay };
      if ((filters as any).isFurnished !== undefined)
        query.isFurnished = (filters as any).isFurnished;
      if ((filters as any).petPolicy)
        query.petPolicy = (filters as any).petPolicy;
      if ((filters as any).availableFrom) {
        query.availableFrom = {
          $lte: new Date((filters as any).availableFrom),
        };
      }
    }

    if (listingType === "sale") {
      if ((filters as any).propertyCondition) {
        query.propertyCondition = { $in: (filters as any).propertyCondition };
      }
      if ((filters as any).priceNegotiable !== undefined) {
        query.priceNegotiable = (filters as any).priceNegotiable;
      }
    }

    if (lat && lng && radius) {
      query.location = {
        $geoWithin: {
          $centerSphere: [[lng, lat], radius / 6378.1],
        },
      };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { neighborhood: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
      ];
    }

    return query;
  }

  
  public async getProperties(
    queryString: ParsedQs,
    userRole?: string,
  ): Promise<IPropertySearchResult> {
    const page = parseInt(queryString.page as string, 10) || 1;
    const limit = parseInt(queryString.limit as string, 10) || 12;

    
    const filterQuery = this._buildFilterQuery(queryString, userRole);

    const findQuery = Property.find(filterQuery)
      .populate("ownerId", "name email phoneNumber avatar slug username")
      .populate("agent", "name email phoneNumber avatar company slug username");

    const countQuery = Property.countDocuments(filterQuery);

    const features = new QueryFeatures(findQuery, queryString)
      .sort()
      .limitFields()
      .paginate();

    const [properties, total] = await Promise.all([
      features.query.lean(),
      countQuery,
    ]);

    const transformedProperties = properties.map((property) =>
      this.transformProperty(property),
    );

    const totalPages = Math.ceil(total / limit);

    return {
      properties: transformedProperties,
      total,
      page,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  public async getAllPropertiesForClient(): Promise<IPropertyResponseBase[]> {
    try {
      const properties = await Property.find({})
        .populate("ownerId", "name email phoneNumber avatar slug username")
        .sort({ createdAt: -1 })
        .lean();

      return properties.map((property) => this.transformProperty(property));
    } catch (error) {
      throw new AppError("Failed to fetch properties", 500);
    }
  }

  public async getPropertyById(identifier: string): Promise<IPropertyResponse | null> {
    const isObjectId = Types.ObjectId.isValid(identifier);
    const query = isObjectId ? { _id: identifier } : { slug: identifier };

    const property = await Property.findOne(query)
      .populate("ownerId", "name email phoneNumber avatar slug username")
      .populate("agent", "name email phoneNumber avatar company slug username")
      .lean();

    if (!property) return null;

    return this.transformProperty(property);
  }

  public async getFeaturedProperties(
    limit: number = 6,
  ): Promise<IPropertyResponse[]> {
    const properties = await Property.find({
      featured: true,
      status: "Available",
      isVerified: false,
    })
      .populate("ownerId", "name email phoneNumber avatar slug username")
      .populate("agent", "name email phoneNumber avatar company slug username")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return properties.map((property) => this.transformProperty(property));
  }

  public async getPropertiesByCity(city: string): Promise<IPropertyResponse[]> {
    const properties = await Property.find({
      city: new RegExp(city, "i"),
      status: "Available",
    })
      .populate("ownerId", "name email phoneNumber avatar slug username")
      .populate("agent", "name email phoneNumber avatar company slug username")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return properties.map((property) => this.transformProperty(property));
  }

  public async updateProperty(
    propertyId: string,
    userId: string,
    updateData: UpdatePropertyInput,
  ): Promise<IProperty | null> {
    const property = await Property.findOne({
      _id: propertyId,
      ownerId: new Types.ObjectId(userId),
    });

    if (!property) {
      throw new AppError("Property not found or you are not the owner", 404);
    }

    const updatePayload: any = { ...updateData };

    if (
      "availableFrom" in updateData &&
      updateData.availableFrom &&
      typeof updateData.availableFrom === "string"
    ) {
      updatePayload.availableFrom = new Date(updateData.availableFrom);
    }

    
    
    delete updatePayload.isVerified;
    delete updatePayload.verificationStatus;
    delete updatePayload.verifiedBy;
    delete updatePayload.verificationNotes;

    const updatedProperty = await Property.findByIdAndUpdate(
      propertyId,
      { $set: updatePayload },
      { new: true, runValidators: true },
    );

    return updatedProperty;
  }

  public async deleteProperty(
    propertyId: string,
    userId: string,
    userRole?: string,
    reason?: string,
  ): Promise<void> {
    const property = await Property.findById(propertyId);

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    
    
    const isAdminOrSupport = this._isAdminOrSupport(userRole);
    const isOwner = property.ownerId.toString() === userId;

    if (!isAdminOrSupport && !isOwner) {
      throw new AppError("You are not authorized to delete this property", 403);
    }

    
    property.isDeleted = true;
    property.deletedAt = new Date();
    property.deletedBy = new Types.ObjectId(userId);
    if (reason) {
      property.deleteReason = reason;
    }

    await property.save();
  }

  
  public async updatePropertyStatus(
    propertyId: string,
    userId: string,
    userRole: string,
    newStatus: "Available" | "Rented" | "Sold",
  ): Promise<IProperty> {
    const property = await Property.findById(propertyId);

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    
    const isOwner = property.ownerId.toString() === userId;
    const isAdmin = userRole === "Admin" || userRole === "admin";

    if (!isOwner && !isAdmin) {
      throw new AppError(
        "Only the property owner or an admin can change the property status",
        403,
      );
    }

    
    
    if (
      !isAdmin &&
      property.verificationStatus !== "approved" &&
      newStatus !== "Available"
    ) {
      throw new AppError(
        "Cannot mark an unverified property as rented or sold. Please wait for verification.",
        400,
      );
    }

    const previousStatus = property.status;

    
    property.status = newStatus;

    
    if (newStatus === "Rented") {
      if ((property as any).isAvailable !== undefined) {
        (property as any).isAvailable = false;
      }
    } else if (newStatus === "Available") {
      
      if ((property as any).isAvailable !== undefined) {
        (property as any).isAvailable = true;
      }
    }

    await property.save();

    
    console.log(
      `[PROPERTY STATUS] Property ${propertyId} changed from "${previousStatus}" to "${newStatus}" by user ${userId} (${userRole})`,
    );

    return property;
  }

  
  public async verifyProperty(
    propertyId: string,
    adminId: string,
    status: "approved" | "rejected" | "pending",
    feedback?: string
  ): Promise<IProperty> {
    const property = await Property.findById(propertyId);

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    property.verificationStatus = status;
    property.isVerified = status === "approved";

    if (feedback) {
      
    }

    await property.save();

    
    const notificationTitle = status === "approved"
      ? "Property Verified"
      : status === "rejected"
        ? "Property Verification Rejected"
        : "Property Verification Pending";

    const notificationMessage = status === "approved"
      ? `Congratulations! Your property "${property.title}" has been verified and is now visible to all users.`
      : status === "rejected"
        ? `Your property "${property.title}" was rejected. Reason: ${feedback || "Does not meet guidelines"}`
        : `Your property "${property.title}" is under review.`;

    
    const { sendNotificationToUser } = await import("../../socket");

    await sendNotificationToUser(property.ownerId.toString(), {
      type: "property",
      title: notificationTitle,
      message: notificationMessage,
      data: {
        propertyId: property._id,
      }
    });

    
    try {
      const owner = await User.findById(property.ownerId);
      if (owner && (status === 'approved' || status === 'rejected')) {
        await emailService.sendEmail({
          to: owner.email,
          subject: status === 'approved' ? "Property Verified! 🎉" : "Verification Update",
          html: getVerificationUpdateTemplate(
            status === 'approved' ? 'verified' : 'rejected',
            property.title
          )
        });
      }
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
    }

    return property;
  }

  public async toggleFavorite(
    propertyId: string,
    userId: string,
  ): Promise<{ favorited: boolean }> {
    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.role === "admin" || user.role === "support") {
      throw new AppError("Admins and support staff cannot add favorites", 403);
    }

    const userObjectId = new Types.ObjectId(userId);
    const propertyObjectId = new Types.ObjectId(propertyId);

    const isFavorited = property.savedBy.some(
      (id: any) => id.toString() === userId,
    );

    if (isFavorited) {
      await Promise.all([
        Property.findByIdAndUpdate(propertyId, {
          $pull: { savedBy: userObjectId },
        }),
        User.findByIdAndUpdate(userId, {
          $pull: { favoriteProperties: propertyObjectId },
        }),
      ]);
      return { favorited: false };
    } else {
      await Promise.all([
        Property.findByIdAndUpdate(propertyId, {
          $addToSet: { savedBy: userObjectId },
        }),
        User.findByIdAndUpdate(userId, {
          $addToSet: { favoriteProperties: propertyObjectId },
        }),
      ]);
      return { favorited: true };
    }
  }

  public async getPropertiesByIds(ids: string[]): Promise<IPropertyResponse[]> {
    const properties = await Property.find({
      _id: { $in: ids },
      isDeleted: { $ne: true },
    })
      .populate("ownerId", "name email phoneNumber avatar username")
      .populate("agent", "name email phoneNumber avatar company username")
      .lean();

    return properties.map((property) => this.transformProperty(property));
  }


  public async getUserProperties(
    userId: string,
    queryString: ParsedQs,
  ): Promise<IPropertySearchResult> {
    const page = parseInt(queryString.page as string, 10) || 1;
    const limit = parseInt(queryString.limit as string, 10) || 10;

    
    
    
    
    

    
    
    

    
    

    

    const {
      listingType,
      propertyType,
      search,
      sort,
    } = queryString as any;

    const query: Record<string, any> = {
      ownerId: new Types.ObjectId(userId),
    };

    if (listingType) query.listingType = listingType;
    if (propertyType && propertyType !== 'all') query.propertyType = propertyType;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { neighborhood: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
      ];
    }

    

    const findQuery = Property.find(query)
      .populate("ownerId", "name email phoneNumber avatar username")
      .populate("agent", "name email phoneNumber avatar company username");

    const countQuery = Property.countDocuments(query);

    const features = new QueryFeatures(findQuery, queryString)
      .sort()
      .paginate();

    const [properties, total] = await Promise.all([
      features.query.lean(),
      countQuery,
    ]);

    const transformedProperties = properties.map((property) =>
      this.transformProperty(property),
    );

    const totalPages = Math.ceil(total / limit);

    return {
      properties: transformedProperties,
      total,
      page,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  public async getUserFavoriteProperties(
    userId: string,
    pageIn: number = 1,
    limitIn: number = 20,
    listingType?: "rent" | "sale",
  ): Promise<IPropertySearchResult> {
    const queryString = {
      page: pageIn.toString(),
      limit: limitIn.toString(),
      sort: "-createdAt",
    } as ParsedQs;

    const userObjectId = new Types.ObjectId(userId);
    const filterQuery: any = { savedBy: userObjectId };

    if (listingType) {
      filterQuery.listingType = listingType;
    }

    const findQuery = Property.find(filterQuery)
      .populate("ownerId", "name email phoneNumber avatar username")
      .populate("agent", "name email phoneNumber avatar company username");

    const countQuery = Property.countDocuments(filterQuery);

    const features = new QueryFeatures(findQuery, queryString)
      .sort()
      .paginate();

    const [properties, total] = await Promise.all([
      features.query.lean(),
      countQuery,
    ]);

    const transformedProperties = properties.map((property) =>
      this.transformProperty(property),
    );

    const totalPages = Math.ceil(total / limitIn);

    return {
      properties: transformedProperties,
      total,
      page: pageIn,
      totalPages,
      hasNext: pageIn < totalPages,
      hasPrev: pageIn > 1,
    };
  }

  public async getAvailableFilters() {
    const [
      cities,
      neighborhoods,
      propertyTypes,
      listingTypes,
      bedOptions,
      amenities,
    ] = await Promise.all([
      Property.distinct("city"),
      Property.distinct("neighborhood"),
      Property.distinct("propertyType"),
      Property.distinct("listingType"),
      Property.distinct("bedrooms"),
      Property.distinct("amenities"),
    ]);

    return {
      cities: cities.filter(Boolean).sort(),
      neighborhoods: neighborhoods.filter(Boolean).sort(),
      propertyTypes: propertyTypes.filter(Boolean).sort(),
      listingTypes: listingTypes.filter(Boolean),
      bedOptions: bedOptions.filter((b: any) => b !== undefined && b !== null).sort((a: any, b: any) => a - b),
      amenities: amenities.filter(Boolean).sort(),
    };
  }

  public async getCityStats(targetCities: string[] = []) {
    if (!targetCities || targetCities.length === 0) {
      
      const [cityStats, neighborhoodStats] = await Promise.all([
        Property.aggregate([
          { $match: { status: "Available", isDeleted: { $ne: true } } },
          { $group: { _id: "$city", count: { $sum: 1 } } },
        ]),
        Property.aggregate([
          { $match: { status: "Available", isDeleted: { $ne: true } } },
          { $group: { _id: "$neighborhood", count: { $sum: 1 } } },
        ]),
      ]);

      const statsMap = new Map<string, number>();
      const addStats = (list: any[]) => {
        list.forEach((item) => {
          if (!item._id) return;
          const name = item._id.trim();
          const current = statsMap.get(name) || 0;
          statsMap.set(name, current + item.count);
        });
      };

      addStats(cityStats);
      addStats(neighborhoodStats);

      return Array.from(statsMap.entries()).map(([name, count]) => ({
        city: name,
        count,
      }));
    }

    
    const facets: any = {};

    targetCities.forEach(city => {
      
      const key = city.replace(/[^a-zA-Z0-9]/g, "_");
      facets[key] = [
        {
          $match: {
            $and: [
              { status: "Available" },
              { isDeleted: { $ne: true } },
              {
                $or: [
                  { city: { $regex: city, $options: 'i' } },
                  { neighborhood: { $regex: city, $options: 'i' } },
                  { address: { $regex: city, $options: 'i' } }
                ]
              }
            ]
          }
        },
        { $count: "count" }
      ];
    });

    const [results] = await Property.aggregate([{ $facet: facets }]);

    
    return targetCities.map(city => {
      const key = city.replace(/[^a-zA-Z0-9]/g, "_");
      const countResult = results[key]?.[0];
      return {
        city: city,
        count: countResult ? countResult.count : 0
      };
    });
  }

  private transformProperty(property: any): IPropertyResponse {
    const baseResponse = {
      id: property._id.toString(),
      slug: property.slug,
      title: property.title,
      description: property.description,
      listingType: property.listingType,
      propertyType: property.propertyType,
      address: property.address,
      city: property.city,
      neighborhood: property.neighborhood,
      state: property.state,
      country: property.country,
      latitude: property.latitude,
      longitude: property.longitude,
      zipCode: property.zipCode,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      areaSize: property.areaSize,
      areaUnit: property.areaUnit,
      yearBuilt: property.yearBuilt,
      lotSize: property.lotSize,
      lotUnit: property.lotUnit,
      amenities: property.amenities || [],
      images: property.images || [],
      videos: property.videos || [],
      floorPlans: property.floorPlans || [],
      status: property.status,
      featured: property.featured,
      isVerified: property.isVerified,
      tags: property.tags || [],
      owner: {
        id: property.ownerId?._id?.toString() || property.ownerId?.toString(),
        name: property.ownerId?.name || "Unknown",
        email: property.ownerId?.email || "",
        phoneNumber: property.ownerId?.phoneNumber,
        avatar: property.ownerId?.avatar,
      },
      agent: property.agent
        ? {
          id: property.agent._id.toString(),
          name: property.agent.name,
          email: property.agent.email,
          phoneNumber: property.agent.phoneNumber,
          avatar: property.agent.avatar,
          company: property.agent.company,
        }
        : undefined,
      views: property.views || 0,
      createdAt: property.createdAt.toISOString(),
      updatedAt: property.updatedAt.toISOString(),
      isNew: this.isNewListing(property.createdAt),
    };

    if (property.listingType === "rent") {
      const rentalResponse: IRentalPropertyResponse = {
        ...baseResponse,
        listingType: "rent",
        pricePerMonth: property.pricePerMonth,
        currency: property.currency || "USD",
        securityDeposit: property.securityDeposit,
        utilityDeposit: property.utilityDeposit,
        maintenanceFee: property.maintenanceFee,
        minimumStay: property.minimumStay,
        maximumStay: property.maximumStay,
        availableFrom:
          property.availableFrom?.toISOString() || new Date().toISOString(),
        leaseDuration: property.leaseDuration,
        isFurnished: property.isFurnished || false,
        utilitiesIncluded: property.utilitiesIncluded || [],
        petPolicy: property.petPolicy || "not-allowed",
        smokingPolicy: property.smokingPolicy || "not-allowed",
        isAvailable:
          property.isAvailable !== undefined ? property.isAvailable : true,
        lastRented: property.lastRented?.toISOString(),
      };
      return rentalResponse;
    } else {
      const saleResponse: ISalePropertyResponse = {
        ...baseResponse,
        listingType: "sale",
        totalPrice: property.totalPrice,
        currency: property.currency || "USD",
        originalPrice: property.originalPrice,
        priceNegotiable:
          property.priceNegotiable !== undefined
            ? property.priceNegotiable
            : true,
        mortgageAvailable:
          property.mortgageAvailable !== undefined
            ? property.mortgageAvailable
            : false,
        propertyCondition: property.propertyCondition || "good",
        ownershipType: property.ownershipType || "freehold",
        hoaFee: property.hoaFee,
        hoaFrequency: property.hoaFrequency,
        taxAmount: property.taxAmount,
        taxYear: property.taxYear,
        timeOnMarket: property.timeOnMarket || 0,
        openHouseDates:
          property.openHouseDates?.map((date: Date) => date.toISOString()) ||
          [],
        offerDeadline: property.offerDeadline?.toISOString(),
      };
      return saleResponse;
    }
  }

  private isNewListing(createdAt: Date, days = 7): boolean {
    const ageDays =
      (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24);
    return ageDays <= days;
  }
}

export const propertyService = new PropertyService();
