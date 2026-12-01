import { GoogleGenerativeAI } from "@google/generative-ai";
import { Request, Response } from 'express';
import httpStatus from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";

/**
 * Generates a basic comparison calculation when AI fails
 * ensuring the user ALWAYS gets a result.
 */
const generateLocalComparison = (properties: any[]) => {
  const titles = properties.map(p => p.title);

  const features = [
    {
      featureName: "Price",
      values: properties.map(p => {
        const price = p.listingType === 'rent' ? p.pricePerMonth : p.totalPrice;
        return `${p.currency || 'BDT'} ${price}${p.listingType === 'rent' ? '/mo' : ''}`;
      }),
      winnerIndex: properties.reduce((minIdx, p, idx, arr) => {
        const pPrice = p.listingType === 'rent' ? p.pricePerMonth : p.totalPrice;
        const minPrice = arr[minIdx].listingType === 'rent' ? arr[minIdx].pricePerMonth : arr[minIdx].totalPrice;
        return pPrice < minPrice ? idx : minIdx;
      }, 0)
    },
    {
      featureName: "Size",
      values: properties.map(p => `${p.areaSize} ${p.areaUnit}`),
      winnerIndex: properties.reduce((maxIdx, p, idx, arr) => p.areaSize > arr[maxIdx].areaSize ? idx : maxIdx, 0)
    },
    {
      featureName: "Configuration",
      values: properties.map(p => `${p.bedrooms} Bed, ${p.bathrooms} Bath`),
      winnerIndex: null
    },
    {
      featureName: "Location",
      values: properties.map(p => `${p.neighborhood}, ${p.city}`),
      winnerIndex: null
    }
  ];

  return {
    title: "Property Comparison Analysis",
    properties: titles,
    features: features,
    summary: `Comparison of ${properties.length} properties. The most affordable option is ${titles[features[0].winnerIndex as number]}.`,
    recommendation: `Based on your selection, ${titles[features[0].winnerIndex as number]} offers the best price value.`
  };
};

const generateComparisonInsight = catchAsync(async (req: Request, res: Response) => {
  const { properties, instruction, language = 'english' } = req.body;

  if (!properties || properties.length === 0) {
    return sendResponse(res, httpStatus.BAD_REQUEST, "Please provide properties to compare.", null);
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    const genAI = new GoogleGenerativeAI(apiKey);
    // Aliases like 'gemini-1.5-flash' or 'gemini-pro' are most reliable
    const modelsToTry = ["gemini-1.5-flash", "gemini-pro", "gemini-flash-latest"];

    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });

        const propertyDetails = properties.map((p: any, index: number) => `
          Property ${index + 1}: ${p.title}
          - Price: ${p.currency || 'BDT'} ${p.listingType === 'rent' ? p.pricePerMonth + '/mo' : p.totalPrice}
          - Bed/Bath: ${p.bedrooms}/${p.bathrooms}
          - Size: ${p.areaSize} ${p.areaUnit}
          - Location: ${p.neighborhood}, ${p.city}
          - Amenities: ${p.amenities?.join(", ")}
        `).join("\n");

        const prompt = `
          Compare these properties:
          ${propertyDetails}
          
          Request: ${instruction}
          Language: ${language === 'bangla' ? 'Bangla' : 'English'}
          
          Return ONLY valid JSON:
          {
            "title": "st",
            "properties": ["st"],
            "features": [{"featureName": "st", "values": ["st"], "winnerIndex": 0}],
            "summary": "st",
            "recommendation": "st"
          }
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        const jsonMatch = text.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
          const data = JSON.parse(jsonMatch[0]);
          return sendResponse(res, httpStatus.OK, "AI comparison generated.", data);
        }
      } catch (error: any) {
        console.warn(`AI: ${modelName} failed.`, error.message);
        // Continue to next model or fallback
      }
    }
  }

  // FAILSAFE: If all AI attempts fail or no API key, use Local Logic
  console.log("AI: All models failed or no key. Using Local Comparison Engine.");
  const localData = generateLocalComparison(properties);
  sendResponse(res, httpStatus.OK, "Comparison generated locally (AI Unavailable).", localData);
});

export const AIController = {
  generateComparisonInsight
};
