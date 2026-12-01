

import swaggerJsdoc from "swagger-jsdoc";

const swaggerDefinition = {
  openapi: "3.0.0",
  info: {
    title: "HomeConnect API",
    version: "1.0.0",
    description: `
## 🏠 HomeConnect - Real Estate & Rent Management System

Welcome to the HomeConnect API documentation. This API powers a unified platform 
for property listing (Rent/Sell) and rent management (Payment tracking, dashboards).

### 🔑 Authentication
Most endpoints require a Bearer token. Include it in your request headers:
\`\`\`
Authorization: Bearer <your_jwt_token>
\`\`\`

### 👥 User Roles
- **Tenant**: Can browse properties, make bookings, pay rent
- **Landlord**: Can list properties, manage tenants, collect rent
- **Admin**: Full system access, property verification
- **Support**: Customer support and maintenance handling

### 📧 Contact
For API support, contact the development team.
    `,
    contact: {
      name: "HomeConnect Support",
      email: "support@homeconnect.com",
    },
    license: {
      name: "MIT",
      url: "https://opensource.org/licenses/MIT",
    },
  },
  servers: [
    {
      url: "http://localhost:5000/api",
      description: "Localhost (Node dev server)",
    },
    {
      url: "https://hceub.vercel.app/api",
      description: "Vercel Production (hceub.vercel.app)",
    },
  ],
  tags: [
    {
      name: "Admin",
      description: "Admin operations - Property verification & management",
    },
    {
      name: "Auth",
      description: "Authentication & Authorization endpoints",
    },
    {
      name: "Users",
      description: "User management endpoints",
    },
    {
      name: "Properties",
      description: "Property listing and management",
    },
    {
      name: "Bookings",
      description: "Booking and reservation management",
    },
    {
      name: "Payments",
      description: "Payment processing with Stripe",
    },
    {
      name: "Dashboard",
      description: "Dashboard statistics and maintenance requests",
    },
    {
      name: "Upload",
      description: "File upload to Cloudinary",
    },
    {
      name: "Votes",
      description: "Property voting and ranking system",
    },
    {
      name: "Chat",
      description: "Real-time messaging between users",
    },
    {
      name: "Notifications",
      description: "User notifications and alerts",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Enter your JWT token obtained from /auth/login",
      },
    },
    schemas: {
      
      User: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          name: { type: "string", example: "John Doe" },
          email: {
            type: "string",
            format: "email",
            example: "john@example.com",
          },
          role: {
            type: "string",
            enum: ["tenant", "landlord", "admin", "support"],
            example: "Guest",
          },
          phoneNumber: { type: "string", example: "+1234567890" },
          avatar: {
            type: "string",
            nullable: true,
            example: "https://cloudinary.com/avatar.jpg",
          },
          isEmailVerified: { type: "boolean", example: true },
          isActive: { type: "boolean", example: true },
          lastLogin: { type: "string", format: "date-time" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password", "role"],
        properties: {
          name: {
            type: "string",
            minLength: 2,
            maxLength: 100,
            example: "John Doe",
          },
          email: {
            type: "string",
            format: "email",
            example: "john@example.com",
          },
          password: {
            type: "string",
            minLength: 6,
            example: "securePassword123",
          },
          role: {
            type: "string",
            enum: ["tenant", "landlord"],
            example: "Guest",
          },
          phoneNumber: { type: "string", example: "+1234567890" },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "john@example.com",
          },
          password: { type: "string", example: "securePassword123" },
        },
      },
      AuthResponse: {
        type: "object",
        description:
          "Full auth response (legacy - includes refreshToken in body)",
        properties: {
          user: { $ref: "#/components/schemas/User" },
          token: {
            type: "string",
            example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
          },
          expiresIn: { type: "string", example: "15m" },
          refreshToken: {
            type: "string",
            example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
          },
        },
      },
      AuthResponseSecure: {
        type: "object",
        description:
          "Secure auth response - refreshToken is set as HTTP-only cookie, not in body",
        properties: {
          user: { $ref: "#/components/schemas/User" },
          token: {
            type: "string",
            description: "JWT access token - store in memory, not localStorage",
            example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
          },
          expiresIn: {
            type: "string",
            description: "Access token expiration time",
            example: "15m",
          },
        },
      },

      
      Property: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          title: {
            type: "string",
            example: "Luxury 3BR Apartment in Downtown",
          },
          description: {
            type: "string",
            example: "Beautiful apartment with city views...",
          },
          listingType: {
            type: "string",
            enum: ["rent", "sale"],
            example: "rent",
          },
          propertyType: {
            type: "string",
            enum: [
              "apartment",
              "house",
              "condo",
              "villa",
              "townhouse",
              "studio",
              "land",
              "commercial",
            ],
            example: "apartment",
          },
          address: { type: "string", example: "123 Main Street" },
          city: { type: "string", example: "Dhaka" },
          neighborhood: { type: "string", example: "Gulshan" },
          state: { type: "string", example: "Dhaka Division" },
          country: { type: "string", example: "Bangladesh" },
          latitude: { type: "number", example: 23.8103 },
          longitude: { type: "number", example: 90.4125 },
          bedrooms: { type: "integer", example: 3 },
          bathrooms: { type: "integer", example: 2 },
          areaSize: { type: "number", example: 1500 },
          areaUnit: {
            type: "string",
            enum: ["sqft", "sqm", "acres", "hectares"],
            example: "sqft",
          },
          pricePerMonth: { type: "number", example: 25000 },
          totalPrice: { type: "number", example: 5000000 },
          status: {
            type: "string",
            enum: [
              "Available",
              "Pending",
              "Sold",
              "Rented",
              "Maintenance",
              "Unavailable",
            ],
            example: "available",
          },
          isVerified: { type: "boolean", example: false },
          verificationStatus: {
            type: "string",
            enum: ["pending", "under_review", "approved", "rejected"],
            example: "pending",
          },
          featured: { type: "boolean", example: false },
          images: {
            type: "array",
            items: { type: "string" },
            example: [
              "https://cloudinary.com/img1.jpg",
              "https://cloudinary.com/img2.jpg",
            ],
          },
          amenities: {
            type: "array",
            items: { type: "string" },
            example: ["WiFi", "Parking", "Gym", "Pool"],
          },
          owner: { $ref: "#/components/schemas/User" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      CreatePropertyRequest: {
        type: "object",
        required: [
          "title",
          "description",
          "listingType",
          "propertyType",
          "address",
          "city",
          "neighborhood",
          "state",
          "latitude",
          "longitude",
          "bedrooms",
          "bathrooms",
          "areaSize",
          "areaUnit",
          "amenities",
        ],
        properties: {
          title: {
            type: "string",
            minLength: 10,
            maxLength: 200,
            example: "Luxury 3BR Apartment in Downtown",
          },
          description: {
            type: "string",
            minLength: 50,
            maxLength: 5000,
            example:
              "Beautiful apartment with stunning city views, modern amenities, and excellent location...",
          },
          listingType: {
            type: "string",
            enum: ["rent", "sale"],
            example: "rent",
          },
          propertyType: { type: "string", example: "apartment" },
          address: { type: "string", example: "123 Main Street" },
          city: { type: "string", example: "Dhaka" },
          neighborhood: { type: "string", example: "Gulshan" },
          state: { type: "string", example: "Dhaka Division" },
          country: {
            type: "string",
            default: "Bangladesh",
            example: "Bangladesh",
          },
          latitude: { type: "number", example: 23.8103 },
          longitude: { type: "number", example: 90.4125 },
          bedrooms: { type: "integer", minimum: 0, example: 3 },
          bathrooms: { type: "integer", minimum: 0, example: 2 },
          areaSize: { type: "number", minimum: 1, example: 1500 },
          areaUnit: {
            type: "string",
            enum: ["sqft", "sqm", "acres", "hectares"],
            example: "sqft",
          },
          pricePerMonth: {
            type: "number",
            description: "Required if listingType is rent",
            example: 25000,
          },
          totalPrice: {
            type: "number",
            description: "Required if listingType is sale",
            example: 5000000,
          },
          amenities: {
            type: "array",
            items: { type: "string" },
            example: ["WiFi", "Parking"],
          },
        },
      },
      PropertySearchResult: {
        type: "object",
        properties: {
          properties: {
            type: "array",
            items: { $ref: "#/components/schemas/Property" },
          },
          total: { type: "integer", example: 150 },
          page: { type: "integer", example: 1 },
          totalPages: { type: "integer", example: 15 },
          hasNext: { type: "boolean", example: true },
          hasPrev: { type: "boolean", example: false },
        },
      },

      
      Booking: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          property: { $ref: "#/components/schemas/Property" },
          tenant: { $ref: "#/components/schemas/User" },
          landlord: { $ref: "#/components/schemas/User" },
          checkIn: { type: "string", format: "date", example: "2025-01-15" },
          checkOut: { type: "string", format: "date", example: "2025-07-15" },
          totalDays: { type: "integer", example: 180 },
          totalAmount: { type: "number", example: 150000 },
          securityDeposit: { type: "number", example: 25000 },
          status: {
            type: "string",
            enum: ["pending", "confirmed", "cancelled", "completed"],
            example: "pending",
          },
          paymentStatus: {
            type: "string",
            enum: ["pending", "paid", "failed", "refunded"],
            example: "pending",
          },
          stripeSessionId: { type: "string", nullable: true },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      CreateBookingRequest: {
        type: "object",
        required: ["propertyId", "checkIn", "checkOut"],
        properties: {
          propertyId: { type: "string", example: "507f1f77bcf86cd799439011" },
          checkIn: { type: "string", format: "date", example: "2025-01-15" },
          checkOut: { type: "string", format: "date", example: "2025-07-15" },
          specialRequests: {
            type: "string",
            example: "Early check-in if possible",
          },
        },
      },

      
      DashboardStats: {
        type: "object",
        properties: {
          totalProperties: { type: "integer", example: 50 },
          totalPropertiesForRent: { type: "integer", example: 35 },
          totalPropertiesForSale: { type: "integer", example: 15 },
          occupiedProperties: { type: "integer", example: 20 },
          totalUsers: { type: "integer", example: 500 },
          totalLandlords: { type: "integer", example: 75 },
          pendingMaintenance: { type: "integer", example: 8 },
          totalRevenue: { type: "number", example: 1250000 },
        },
      },
      MaintenanceRequest: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          property: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
              address: { type: "string" },
            },
          },
          tenant: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              avatar: { type: "string" },
            },
          },
          title: { type: "string", example: "Leaking faucet in kitchen" },
          description: {
            type: "string",
            example: "The kitchen faucet has been leaking for 2 days...",
          },
          status: {
            type: "string",
            enum: ["pending", "in_progress", "completed", "cancelled"],
            example: "pending",
          },
          priority: {
            type: "string",
            enum: ["low", "medium", "high"],
            example: "medium",
          },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      CreateMaintenanceRequest: {
        type: "object",
        required: ["property", "title", "description"],
        properties: {
          property: {
            type: "string",
            description: "Property ID",
            example: "507f1f77bcf86cd799439011",
          },
          title: {
            type: "string",
            maxLength: 200,
            example: "Leaking faucet in kitchen",
          },
          description: {
            type: "string",
            maxLength: 2000,
            example: "The kitchen faucet has been leaking...",
          },
          priority: {
            type: "string",
            enum: ["low", "medium", "high"],
            default: "medium",
          },
        },
      },

      
      AdminStats: {
        type: "object",
        properties: {
          totalProperties: { type: "integer", example: 150 },
          verification: {
            type: "object",
            properties: {
              pending: { type: "integer", example: 25 },
              underReview: { type: "integer", example: 10 },
              approved: { type: "integer", example: 100 },
              rejected: { type: "integer", example: 15 },
            },
          },
          propertyStatus: {
            type: "object",
            properties: {
              Available: { type: "integer", example: 80 },
              Rented: { type: "integer", example: 50 },
              Sold: { type: "integer", example: 20 },
            },
          },
        },
      },
      VerificationDocument: {
        type: "object",
        properties: {
          url: {
            type: "string",
            example: "https://res.cloudinary.com/demo/ownership-doc.pdf",
          },
          type: {
            type: "string",
            enum: ["ownership", "identity", "utility_bill", "other"],
            example: "ownership",
          },
          uploadedAt: { type: "string", format: "date-time" },
        },
      },
      PendingProperty: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          title: { type: "string", example: "Luxury 3BR Apartment" },
          address: { type: "string", example: "123 Main Street" },
          city: { type: "string", example: "Dhaka" },
          images: {
            type: "array",
            items: { type: "string" },
            example: ["https://cloudinary.com/img1.jpg"],
          },
          owner: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string", example: "John Doe" },
              email: { type: "string", example: "john@example.com" },
              phoneNumber: { type: "string", example: "+1234567890" },
              avatar: { type: "string", nullable: true },
            },
          },
          verificationStatus: {
            type: "string",
            enum: ["pending", "under_review", "approved", "rejected"],
            example: "pending",
          },
          documents: {
            type: "array",
            items: { $ref: "#/components/schemas/VerificationDocument" },
          },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      PropertyWithVerification: {
        allOf: [
          { $ref: "#/components/schemas/Property" },
          {
            type: "object",
            properties: {
              verificationStatus: {
                type: "string",
                enum: ["pending", "under_review", "approved", "rejected"],
                example: "approved",
              },
              verificationNotes: {
                type: "string",
                nullable: true,
                example: "All documents verified successfully",
              },
              verificationDate: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              verifiedBy: {
                type: "object",
                nullable: true,
                properties: {
                  id: { type: "string" },
                  name: { type: "string", example: "Admin User" },
                  email: { type: "string", example: "admin@homeconnect.com" },
                },
              },
              documents: {
                type: "array",
                items: { $ref: "#/components/schemas/VerificationDocument" },
              },
            },
          },
        ],
      },
      VerifyPropertyRequest: {
        type: "object",
        required: ["verificationStatus"],
        properties: {
          verificationStatus: {
            type: "string",
            enum: ["pending", "under_review", "approved", "rejected"],
            description: "The new verification status to set",
            example: "approved",
          },
          verificationNotes: {
            type: "string",
            maxLength: 1000,
            description: "Optional notes about the verification decision",
            example: "All ownership documents verified. Property approved.",
          },
        },
      },
      AddDocumentRequest: {
        type: "object",
        required: ["url", "type"],
        properties: {
          url: {
            type: "string",
            format: "uri",
            description: "Cloudinary URL of the uploaded document",
            example: "https://res.cloudinary.com/demo/ownership-proof.pdf",
          },
          type: {
            type: "string",
            enum: ["ownership", "identity", "utility_bill", "other"],
            description: "Type of verification document",
            example: "ownership",
          },
        },
      },
      Pagination: {
        type: "object",
        properties: {
          total: { type: "integer", example: 100 },
          page: { type: "integer", example: 1 },
          totalPages: { type: "integer", example: 10 },
          hasNext: { type: "boolean", example: true },
          hasPrev: { type: "boolean", example: false },
        },
      },

      
      PaymentResponse: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          booking: {
            type: "object",
            properties: {
              id: { type: "string" },
              checkIn: { type: "string", format: "date" },
              checkOut: { type: "string", format: "date" },
            },
          },
          property: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
              address: { type: "string" },
            },
          },
          tenant: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              email: { type: "string" },
              avatar: { type: "string" },
            },
          },
          landlord: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              email: { type: "string" },
            },
          },
          type: {
            type: "string",
            enum: ["rent", "security_deposit", "booking", "maintenance"],
            example: "rent",
          },
          amount: { type: "number", example: 25000 },
          currency: { type: "string", example: "USD" },
          status: {
            type: "string",
            enum: [
              "pending",
              "processing",
              "paid",
              "failed",
              "refunded",
              "cancelled",
            ],
            example: "pending",
          },
          method: {
            type: "string",
            enum: ["card", "bank_transfer", "cash", "other"],
            example: "card",
          },
          rentMonth: { type: "string", format: "date", example: "2025-01-01" },
          dueDate: { type: "string", format: "date", example: "2025-01-05" },
          paidAt: { type: "string", format: "date-time", nullable: true },
          lateFee: { type: "number", example: 0 },
          isLate: { type: "boolean", example: false },
          transactionId: { type: "string", example: "PAY-M2H8J9-ABC123" },
          receiptUrl: { type: "string", nullable: true },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      CreateRentPaymentRequest: {
        type: "object",
        required: ["bookingId", "amount", "rentMonth"],
        properties: {
          bookingId: { type: "string", example: "507f1f77bcf86cd799439011" },
          amount: {
            type: "number",
            minimum: 1,
            description: "Rent amount in dollars",
            example: 25000,
          },
          rentMonth: {
            type: "string",
            format: "date",
            description:
              "The month this rent payment is for (first day of month)",
            example: "2025-01-01",
          },
          method: {
            type: "string",
            enum: ["card", "bank_transfer", "cash", "other"],
            default: "card",
          },
          notes: {
            type: "string",
            maxLength: 500,
            example: "January rent payment",
          },
        },
      },
      UpcomingPayment: {
        type: "object",
        properties: {
          id: { type: "string" },
          bookingId: { type: "string" },
          property: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
              address: { type: "string" },
            },
          },
          amount: { type: "number", example: 25000 },
          dueDate: { type: "string", format: "date" },
          rentMonth: { type: "string", format: "date" },
          daysUntilDue: { type: "integer", example: 5 },
          isOverdue: { type: "boolean", example: false },
        },
      },
      LandlordEarnings: {
        type: "object",
        properties: {
          totalEarnings: { type: "number", example: 1250000 },
          pendingPayments: { type: "number", example: 75000 },
          thisMonthEarnings: { type: "number", example: 150000 },
          lastMonthEarnings: { type: "number", example: 125000 },
          breakdown: {
            type: "object",
            properties: {
              rent: { type: "number", example: 1100000 },
              securityDeposits: { type: "number", example: 125000 },
              lateFees: { type: "number", example: 25000 },
            },
          },
          recentPayments: {
            type: "array",
            items: { $ref: "#/components/schemas/PaymentResponse" },
          },
        },
      },
      PaymentSummary: {
        type: "object",
        properties: {
          totalPaid: { type: "number", example: 150000 },
          totalPending: { type: "number", example: 25000 },
          totalOverdue: { type: "number", example: 0 },
          paymentCount: { type: "integer", example: 12 },
          onTimePayments: { type: "integer", example: 10 },
          latePayments: { type: "integer", example: 2 },
        },
      },

      
      ChatMessage: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          sender: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string", example: "John Doe" },
              avatar: { type: "string", nullable: true },
            },
          },
          receiver: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string", example: "Jane Smith" },
              avatar: { type: "string", nullable: true },
            },
          },
          message: {
            type: "string",
            example: "Hello! Is the property still available?",
          },
          isRead: { type: "boolean", example: false },
          readAt: { type: "string", format: "date-time", nullable: true },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      SendMessageRequest: {
        type: "object",
        required: ["receiverId", "message"],
        properties: {
          receiverId: { type: "string", example: "507f1f77bcf86cd799439011" },
          message: {
            type: "string",
            maxLength: 2000,
            example: "Hi, I'm interested in your property.",
          },
        },
      },
      Conversation: {
        type: "object",
        properties: {
          participant: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string", example: "Jane Smith" },
              avatar: { type: "string", nullable: true },
            },
          },
          lastMessage: {
            type: "object",
            properties: {
              content: { type: "string", example: "Thanks for your interest!" },
              timestamp: { type: "string", format: "date-time" },
              isFromMe: { type: "boolean", example: false },
            },
          },
          unreadCount: { type: "integer", example: 3 },
        },
      },

      
      Notification: {
        type: "object",
        properties: {
          id: { type: "string", example: "507f1f77bcf86cd799439011" },
          type: {
            type: "string",
            enum: [
              "message",
              "booking",
              "payment",
              "property",
              "maintenance",
              "system",
            ],
            example: "booking",
          },
          title: { type: "string", example: "Booking Confirmed" },
          message: {
            type: "string",
            example: "Your booking for Luxury Apartment has been confirmed.",
          },
          data: {
            type: "object",
            description: "Additional data related to the notification",
            example: { bookingId: "507f1f77bcf86cd799439011" },
          },
          isRead: { type: "boolean", example: false },
          readAt: { type: "string", format: "date-time", nullable: true },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      NotificationStats: {
        type: "object",
        properties: {
          total: { type: "integer", example: 50 },
          unread: { type: "integer", example: 5 },
          byType: {
            type: "object",
            properties: {
              message: { type: "integer", example: 15 },
              booking: { type: "integer", example: 10 },
              payment: { type: "integer", example: 8 },
              property: { type: "integer", example: 7 },
              maintenance: { type: "integer", example: 5 },
              system: { type: "integer", example: 5 },
            },
          },
        },
      },

      
      SuccessResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: {
            type: "string",
            example: "Operation completed successfully",
          },
          data: { type: "object" },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          error: { type: "string", example: "Something went wrong" },
          statusCode: { type: "integer", example: 400 },
        },
      },
      MessageResponse: {
        type: "object",
        properties: {
          message: { type: "string", example: "Operation successful" },
        },
      },
      UploadResponse: {
        type: "object",
        properties: {
          url: {
            type: "string",
            example: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
          },
          publicId: {
            type: "string",
            example: "homeconnect/properties/abc123",
          },
        },
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const options: swaggerJsdoc.Options = {
  swaggerDefinition,
  
  apis: ["./src/models/*/*.routes.ts", "./src/routes/*.ts"],
};

export const swaggerSpec = swaggerJsdoc(options);
export default swaggerSpec;
