
import dotenv from "dotenv";
import mongoose from "mongoose";
import { Property } from "../models/property/property.model";
import { User } from "../models/user/user.models";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "";

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is not defined in environment variables");
  process.exit(1);
}

const customLocations = [
  { city: "Sylhet", neighborhood: "Zindabazar", lat: 24.8949, lng: 91.8687, state: "Sylhet" },
  { city: "Dhaka", neighborhood: "Nikunja 2", lat: 23.8290, lng: 90.4180, state: "Dhaka" },
  { city: "Rajshahi", neighborhood: "Padma Garden", lat: 24.3745, lng: 88.6042, state: "Rajshahi" },
  { city: "Rangpur", neighborhood: "Dharla", lat: 25.7439, lng: 89.2752, state: "Rangpur" },
  { city: "Chittagong", neighborhood: "Khulshi", lat: 22.3569, lng: 91.7832, state: "Chittagong" },
];

const seedMakersStackProperties = async () => {
  try {
    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB Connected");

    console.log("🔍 Finding makersstack@gmail.com...");
    const user = await User.findOne({ email: "makersstack@gmail.com" });

    if (!user) {
      console.error("❌ User makersstack@gmail.com not found. Please register or seed the user first.");
      process.exit(1);
    }
    console.log(`👤 Using user: ${user.name} (${user.email})`);

    const propertyTemplates = [
      // Sylhet
      {
        title: "Modern Duplex in the Heart of Sylhet",
        listingType: "rent",
        price: 45000,
        loc: customLocations[0],
        images: ["https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80"]
      },
      {
        title: "Eco-Friendly Tea Garden Resort House",
        listingType: "sale",
        price: 25000000,
        loc: customLocations[0],
        images: ["https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=800&q=80"]
      },
      // Nikunja
      {
        title: "Executive Apartment near Airport (Nikunja)",
        listingType: "rent",
        price: 60000,
        loc: customLocations[1],
        images: ["https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80"]
      },
      {
        title: "Commercial Office Penthouse in Nikunja",
        listingType: "sale",
        price: 35000000,
        loc: customLocations[1],
        images: ["https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80"]
      },
      // Rajshahi
      {
        title: "Padma View Riverside Villa",
        listingType: "rent",
        price: 30000,
        loc: customLocations[2],
        images: ["https://images.unsplash.com/photo-1628592102751-ba83b03bc672?auto=format&fit=crop&w=800&q=80"]
      },
      {
        title: "Modern Residential Flat in Rajshahi City",
        listingType: "sale",
        price: 12000000,
        loc: customLocations[2],
        images: ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"]
      },
      // Rangpur
      {
        title: "Traditional Heritage Bungalow with Garden",
        listingType: "rent",
        price: 20000,
        loc: customLocations[3],
        images: ["https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?auto=format&fit=crop&w=800&q=80"]
      },
      {
        title: "Modern North Bengal Farmhouse",
        listingType: "sale",
        price: 8500000,
        loc: customLocations[3],
        images: ["https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80"]
      },
      // Chittagong
      {
        title: "Hillside Mansion with Panoramic View",
        listingType: "rent",
        price: 75000,
        loc: customLocations[4],
        images: ["https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=800&q=80"]
      },
      {
        title: "Sea Facing Luxury Condo - Bay of Bengal View",
        listingType: "sale",
        price: 45000000,
        loc: customLocations[4],
        images: ["https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=800&q=80"]
      },
    ];

    for (const template of propertyTemplates) {
      const propertyData = {
        title: template.title,
        description: `Experience luxury living at this prime location in ${template.loc.neighborhood}, ${template.loc.city}. This ${template.listingType === "rent" ? "rental" : "sale"} property offers state-of-the-art facilities, excellent security, and breathtaking views. Ideal for high-end lifestyle seekers.`,
        listingType: template.listingType,
        propertyType: "apartment",
        address: `${template.loc.neighborhood}, Street 12, Area 5`,
        city: template.loc.city,
        neighborhood: template.loc.neighborhood,
        state: template.loc.state,
        country: "Bangladesh",
        zipCode: "3000",
        latitude: template.loc.lat,
        longitude: template.loc.lng,
        location: {
          type: "Point",
          coordinates: [template.loc.lng, template.loc.lat]
        },
        bedrooms: template.listingType === "rent" ? 3 : 4,
        bathrooms: 3,
        areaSize: template.listingType === "rent" ? 1600 : 2500,
        areaUnit: "sqft",
        yearBuilt: 2023,
        amenities: ["Security", "Parking", "Gym", "Garden", "Modern Kitchen", "Power Backup"],
        images: template.images,
        status: "Available",
        isVerified: true,
        verificationStatus: "approved",
        ownerId: user._id,
        currency: "BDT",
        isAvailable: true,
        availableFrom: new Date(),
        propertyCondition: "excellent",
        ownershipType: template.listingType === "sale" ? "freehold" : undefined,
        ...(template.listingType === "rent"
          ? { pricePerMonth: template.price, securityDeposit: template.price * 2, minimumStay: 6 }
          : { totalPrice: template.price, priceNegotiable: true, propertyCondition: "new-construction" }
        )
      };

      console.log(`💾 Saving ${template.listingType} property: ${template.title}...`);
      await Property.create(propertyData);
    }

    console.log("✨ Successfully seeded 10 properties for makersstack@gmail.com! 🇧🇩");

    await mongoose.connection.close();
    console.log("👋 Connection closed");
    process.exit(0);

  } catch (error) {
    console.error("❌ Error seeding properties:", error);
    process.exit(1);
  }
};

seedMakersStackProperties();
