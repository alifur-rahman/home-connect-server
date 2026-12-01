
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

const dhakaLocations = [
  { city: "Dhaka", neighborhood: "Gulshan 2", lat: 23.7925, lng: 90.4167, zip: "1212" },
  { city: "Dhaka", neighborhood: "Banani", lat: 23.7937, lng: 90.4031, zip: "1213" },
  { city: "Dhaka", neighborhood: "Dhanmondi", lat: 23.7461, lng: 90.3742, zip: "1205" },
  { city: "Dhaka", neighborhood: "Bashundhara R/A", lat: 23.8223, lng: 90.4219, zip: "1229" },
  { city: "Dhaka", neighborhood: "Uttara", lat: 23.8728, lng: 90.3984, zip: "1230" },
  { city: "Dhaka", neighborhood: "Mirpur DOHS", lat: 23.8365, lng: 90.3695, zip: "1216" },
  { city: "Dhaka", neighborhood: "Mohammadpur", lat: 23.7658, lng: 90.3584, zip: "1207" },
  { city: "Dhaka", neighborhood: "Lalmatia", lat: 23.7583, lng: 90.3722, zip: "1207" },
  { city: "Dhaka", neighborhood: "Baridhara", lat: 23.8057, lng: 90.4162, zip: "1212" },
  { city: "Dhaka", neighborhood: "Niketon", lat: 23.7740, lng: 90.4110, zip: "1212" },
];

const seedProperties = async () => {
  try {
    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB Connected");

    console.log("🔍 Finding a landlord/user...");
    // Try to find a specific landlord or admin, fallback to any user
    let user = await User.findOne({ role: "landlord" });
    if (!user) {
      user = await User.findOne({ role: "admin" });
    }
    if (!user) {
      user = await User.findOne({});
    }

    if (!user) {
      console.error("❌ No user found. Please seed users first.");
      process.exit(1);
    }
    console.log(`👤 Using user: ${user.name} (${user.email})`);

    // 5 Rental Properties
    for (let i = 0; i < 5; i++) {
      const loc = dhakaLocations[i];
      const propertyData = {
        title: `Luxury Apartment in ${loc.neighborhood}`,
        description: `A beautiful and spacious apartment located in the heart of ${loc.neighborhood}, Dhaka. Features modern amenities, 24/7 security, and generator backup. Perfect for families or professionals. Close to schools, shopping malls, and hospitals.`,
        listingType: "rent",
        propertyType: "apartment",
        address: `Block-C, Road-12, House-25, ${loc.neighborhood}`,
        city: loc.city,
        neighborhood: loc.neighborhood,
        state: "Dhaka",
        country: "Bangladesh",
        zipCode: loc.zip,
        latitude: loc.lat,
        longitude: loc.lng,
        location: {
          type: "Point",
          coordinates: [loc.lng, loc.lat]
        },
        bedrooms: 3,
        bathrooms: 3,
        areaSize: 1800 + (i * 100),
        areaUnit: "sqft",
        yearBuilt: 2020 + i,
        amenities: ["Elevator", "Generator", "Parking", "Security", "CCTV", "Intercom", "Gas", "Hot Water"],
        images: [
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1484154218962-a1c002085d2f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        ],
        status: "Available",
        isVerified: true,
        verificationStatus: "approved",
        ownerId: user._id,
        pricePerMonth: 35000 + (i * 5000), // 35k - 55k BDT
        currency: "BDT",
        securityDeposit: 35000 + (i * 5000),
        minimumStay: 6,
        availableFrom: new Date(),
        isFurnished: i % 2 === 0, // Alternate furnished/unfurnished
        utilitiesIncluded: ["Water", "Service Charge"],
        petPolicy: "not-allowed",
        smokingPolicy: "not-allowed",
        isAvailable: true
      };
      console.log(`💾 Saving rental property ${i + 1}...`);
      await Property.create(propertyData);
    }

    // 5 Sale Properties
    for (let i = 0; i < 5; i++) {
      const loc = dhakaLocations[i + 5];
      const propertyData = {
        title: `Exclusive Flat for Sale in ${loc.neighborhood}`,
        description: `Brand new ready flat available for sale in ${loc.neighborhood}. South facing, corner plot, high-quality fittings and fixtures. Handover soon. Great investment opportunity in a prime location.`,
        listingType: "sale",
        propertyType: "apartment",
        address: `Block-A, Road-5, House-10, ${loc.neighborhood}`,
        city: loc.city,
        neighborhood: loc.neighborhood,
        state: "Dhaka",
        country: "Bangladesh",
        zipCode: loc.zip,
        latitude: loc.lat,
        longitude: loc.lng,
        location: {
          type: "Point",
          coordinates: [loc.lng, loc.lat]
        },
        bedrooms: 4,
        bathrooms: 4,
        areaSize: 2200 + (i * 150),
        areaUnit: "sqft",
        amenities: ["Roof Top Garden", "Community Hall", "Prayer Room", "Gym", "Concierge", "Fire Safety", "Driver's Room"],
        images: [
          "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600596542815-22b5c1221b82?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        ],
        status: "Available",
        isVerified: true,
        verificationStatus: "approved",
        ownerId: user._id,
        totalPrice: 15000000 + (i * 2000000), // 1.50 Crore - 2.30 Crore BDT
        currency: "BDT",
        priceNegotiable: true,
        mortgageAvailable: true,
        propertyCondition: "new-construction",
        ownershipType: "freehold",
        taxAmount: 5000,
        taxYear: 2024
      };
      console.log(`💾 Saving sale property ${i + 1}...`);
      await Property.create(propertyData);
    }

    console.log("✨ Successfully seeded 10 Bangladeshi properties (5 Rent, 5 Sale)! 🇧🇩");

    await mongoose.connection.close();
    console.log("👋 Connection closed");
    process.exit(0);

  } catch (error) {
    console.error("❌ Error seeding properties:");
    // @ts-ignore
    if (error.writeErrors) {
      // @ts-ignore
      error.writeErrors.forEach((e: any) => console.error(e.err));
    }
    // @ts-ignore
    if (error.errors) {
      // @ts-ignore
      Object.keys(error.errors).forEach(key => {
        // @ts-ignore
        console.error(`Validation Error [${key}]: ${error.errors[key].message}`);
      });
    }
    console.error(JSON.stringify(error, null, 2));
    process.exit(1);
  }
};

seedProperties();
