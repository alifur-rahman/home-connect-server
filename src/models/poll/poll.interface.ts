

import { Document, Types } from "mongoose";


export type PollType =
  | "maintenance_priority"
  | "amenity_selection"
  | "community_decision"
  | "vendor_selection"
  | "budget_allocation"
  | "custom";


export type PollStatus = "draft" | "active" | "closed" | "archived";


export type AllowedVoters =
  | "all_tenants"
  | "property_tenants"
  | "landlords_only"
  | "admin_only"
  | "custom";


export interface IPollOption {
  id: Types.ObjectId;
  text: string;
  description?: string;
  imageUrl?: string;
  voteCount?: number; 
}


export interface IPoll extends Document {
  
  title: string;
  description?: string;
  pollType: PollType;

  
  options: IPollOption[];

  
  propertyId?: Types.ObjectId;
  buildingId?: Types.ObjectId; 
  communityId?: Types.ObjectId; 

  
  allowedVoters: AllowedVoters;
  customVoterIds?: Types.ObjectId[];
  maxVotesPerUser: number;
  allowMultipleSelections: boolean;

  
  status: PollStatus;
  startDate?: Date;
  endDate?: Date;
  createdBy: Types.ObjectId;

  
  totalVotes: number; 
  isAnonymous: boolean;
  showResultsBeforeClose: boolean;

  
  isDeleted: boolean;
  deletedAt?: Date;

  
  createdAt: Date;
  updatedAt: Date;
}


export interface IPollDocument extends IPoll, Document {}


export interface ICreatePollRequest {
  title: string;
  description?: string;
  pollType: PollType;
  options: Array<{
    text: string;
    description?: string;
    imageUrl?: string;
  }>;
  propertyId?: string;
  allowedVoters: AllowedVoters;
  customVoterIds?: string[];
  maxVotesPerUser?: number;
  allowMultipleSelections?: boolean;
  startDate?: Date;
  endDate?: Date;
  isAnonymous?: boolean;
  showResultsBeforeClose?: boolean;
}

export interface IUpdatePollRequest {
  title?: string;
  description?: string;
  status?: PollStatus;
  endDate?: Date;
  showResultsBeforeClose?: boolean;
}

export interface IVoteRequest {
  optionId: string;
}


export interface IPollResponse {
  id: string;
  title: string;
  description?: string;
  pollType: PollType;
  options: Array<{
    id: string;
    text: string;
    description?: string;
    imageUrl?: string;
    voteCount: number;
  }>;
  propertyId?: string;
  allowedVoters: AllowedVoters;
  maxVotesPerUser: number;
  allowMultipleSelections: boolean;
  status: PollStatus;
  startDate?: Date;
  endDate?: Date;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  totalVotes: number;
  isAnonymous: boolean;
  showResultsBeforeClose: boolean;
  userVote?: {
    optionId: string;
    votedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface IVoteResponse {
  message: string;
  pollId: string;
  optionId: string;
  totalVotes: number;
}

