

import { Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { Booking } from "../booking/booking.model";
import { MaintenanceRequest } from "../maintenance/maintenance.model";
import { Property } from "../property/property.model";
import { User } from "../user/user.models";
import {
  ICreatePollRequest,
  IPoll,
  IPollResponse,
  IUpdatePollRequest,
  IVoteRequest,
  IVoteResponse,
} from "./poll.interface";
import { Poll } from "./poll.model";
import { PollVote } from "./pollVote.model";

class PollService {
  
  async createPoll(
    userId: string,
    data: ICreatePollRequest,
  ): Promise<IPoll> {
    
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.role !== "landlord" && user.role !== "admin" && user.role !== "support") {
      throw new AppError(
        "Only landlords, admins, and support staff can create polls",
        403,
      );
    }

    
    if (data.propertyId) {
      const property = await Property.findById(data.propertyId);
      if (!property) {
        throw new AppError("Property not found", 404);
      }
    }

    
    const options = data.options.map((opt) => ({
      _id: new Types.ObjectId(),
      text: opt.text,
      description: opt.description,
      imageUrl: opt.imageUrl,
    }));

    
    const poll = await Poll.create({
      title: data.title,
      description: data.description,
      pollType: data.pollType,
      options,
      propertyId: data.propertyId ? new Types.ObjectId(data.propertyId) : undefined,
      allowedVoters: data.allowedVoters,
      customVoterIds: data.customVoterIds
        ? data.customVoterIds.map((id) => new Types.ObjectId(id))
        : undefined,
      maxVotesPerUser: data.maxVotesPerUser || 1,
      allowMultipleSelections: data.allowMultipleSelections || false,
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      endDate: data.endDate ? new Date(data.endDate) : undefined,
      createdBy: new Types.ObjectId(userId),
      isAnonymous: data.isAnonymous || false,
      showResultsBeforeClose: data.showResultsBeforeClose || false,
      status: data.startDate && new Date(data.startDate) <= new Date() ? "active" : "draft",
    });

    return poll;
  }

  
  async getPolls(
    filters: {
      propertyId?: string;
      pollType?: string;
      status?: string;
      createdBy?: string;
      page?: number;
      limit?: number;
    },
    userId?: string,
  ): Promise<{
    polls: IPollResponse[];
    total: number;
    totalPages: number;
    page: number;
    limit: number;
  }> {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    const query: any = { isDeleted: false };

    if (filters.propertyId) {
      query.propertyId = new Types.ObjectId(filters.propertyId);
    }
    if (filters.pollType) {
      query.pollType = filters.pollType;
    }
    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.createdBy) {
      query.createdBy = new Types.ObjectId(filters.createdBy);
    }

    const [polls, total] = await Promise.all([
      Poll.find(query)
        .populate("createdBy", "name email")
        .populate("propertyId", "title address")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Poll.countDocuments(query),
    ]);

    
    const pollsWithVotes = await Promise.all(
      polls.map(async (poll: any) => {
        const voteCounts = await this.getVoteCounts(poll._id.toString());
        const userVote = userId
          ? await this.getUserVote(poll._id.toString(), userId)
          : undefined;

        return {
          ...poll,
          id: poll._id.toString(),
          options: poll.options.map((opt: any) => ({
            id: opt._id.toString(),
            text: opt.text,
            description: opt.description,
            imageUrl: opt.imageUrl,
            voteCount: voteCounts[opt._id.toString()] || 0,
          })),
          totalVotes: Object.values(voteCounts).reduce(
            (sum: number, count: any) => sum + count,
            0,
          ),
          userVote,
          createdBy: {
            id: poll.createdBy._id.toString(),
            name: poll.createdBy.name,
            email: poll.createdBy.email,
          },
        };
      }),
    );

    return {
      polls: pollsWithVotes,
      total,
      totalPages: Math.ceil(total / limit),
      page,
      limit,
    };
  }

  async getPollById(pollId: string, userId?: string): Promise<IPollResponse> {
    const poll = await Poll.findById(pollId)
      .populate("createdBy", "name email")
      .populate("propertyId", "title address")
      .lean();

    if (!poll) {
      throw new AppError("Poll not found", 404);
    }

    if ((poll as any).isDeleted) {
      throw new AppError("Poll not found", 404);
    }

    const voteCounts = await this.getVoteCounts(pollId);
    const userVote = userId ? await this.getUserVote(pollId, userId) : undefined;

    const typedPoll = poll as any;

    return {
      id: typedPoll._id.toString(),
      title: typedPoll.title,
      description: typedPoll.description,
      pollType: typedPoll.pollType,
      options: typedPoll.options.map((opt: any) => ({
        id: opt._id.toString(),
        text: opt.text,
        description: opt.description,
        imageUrl: opt.imageUrl,
        voteCount: voteCounts[opt._id.toString()] || 0,
      })),
      propertyId: typedPoll.propertyId
        ? (typedPoll.propertyId as any)._id.toString()
        : undefined,
      allowedVoters: typedPoll.allowedVoters,
      maxVotesPerUser: typedPoll.maxVotesPerUser,
      allowMultipleSelections: typedPoll.allowMultipleSelections,
      status: typedPoll.status,
      startDate: typedPoll.startDate,
      endDate: typedPoll.endDate,
      createdBy: {
        id: (typedPoll.createdBy as any)._id.toString(),
        name: (typedPoll.createdBy as any).name,
        email: (typedPoll.createdBy as any).email,
      },
      totalVotes: Object.values(voteCounts).reduce(
        (sum: number, count: any) => sum + count,
        0,
      ),
      isAnonymous: typedPoll.isAnonymous,
      showResultsBeforeClose: typedPoll.showResultsBeforeClose,
      userVote,
      createdAt: typedPoll.createdAt,
      updatedAt: typedPoll.updatedAt,
    };
  }

  
  async updatePoll(
    pollId: string,
    userId: string,
    data: IUpdatePollRequest,
  ): Promise<IPoll> {
    const poll = await Poll.findById(pollId);
    if (!poll) {
      throw new AppError("Poll not found", 404);
    }

    
    const user = await User.findById(userId);
    if (
      poll.createdBy.toString() !== userId &&
      user?.role !== "admin" &&
      user?.role !== "support"
    ) {
      throw new AppError("You don't have permission to update this poll", 403);
    }

    
    if (data.title) poll.title = data.title;
    if (data.description !== undefined) poll.description = data.description;
    if (data.status) poll.status = data.status;
    if (data.endDate) poll.endDate = new Date(data.endDate);
    if (data.showResultsBeforeClose !== undefined)
      poll.showResultsBeforeClose = data.showResultsBeforeClose;

    await poll.save();

    
    if (poll.status === "closed") {
      await this.handlePollClosure(poll);
    }

    return poll;
  }

  
  async deletePoll(pollId: string, userId: string): Promise<void> {
    const poll = await Poll.findById(pollId);
    if (!poll) {
      throw new AppError("Poll not found", 404);
    }

    
    const user = await User.findById(userId);
    if (
      poll.createdBy.toString() !== userId &&
      user?.role !== "admin" &&
      user?.role !== "support"
    ) {
      throw new AppError("You don't have permission to delete this poll", 403);
    }

    poll.isDeleted = true;
    poll.deletedAt = new Date();
    await poll.save();
  }

  
  async voteOnPoll(
    pollId: string,
    userId: string,
    data: IVoteRequest,
  ): Promise<IVoteResponse> {
    
    const poll = await Poll.findById(pollId);
    if (!poll || poll.isDeleted) {
      throw new AppError("Poll not found", 404);
    }

    
    if (poll.status !== "active") {
      throw new AppError("Poll is not active. Only active polls can be voted on.", 400);
    }

    
    if (poll.endDate && poll.endDate < new Date()) {
      throw new AppError("Poll has ended. Voting is no longer allowed.", 400);
    }

    
    const option = poll.options.find(
      (opt) => opt._id.toString() === data.optionId,
    );
    if (!option) {
      throw new AppError("Invalid option ID", 400);
    }

    
    const isEligible = await this.checkVoterEligibility(
      poll,
      userId,
    );
    if (!isEligible) {
      throw new AppError(
        "You are not eligible to vote on this poll based on the poll's voter restrictions",
        403,
      );
    }

    
    if (!poll.allowMultipleSelections) {
      const existingVote = await PollVote.findOne({
        pollId: new Types.ObjectId(pollId),
        userId: new Types.ObjectId(userId),
        isDeleted: false,
      });

      if (existingVote) {
        
        existingVote.optionId = new Types.ObjectId(data.optionId);
        existingVote.votedAt = new Date();
        await existingVote.save();
      } else {
        
        await PollVote.create({
          pollId: new Types.ObjectId(pollId),
          userId: new Types.ObjectId(userId),
          optionId: new Types.ObjectId(data.optionId),
          propertyId: poll.propertyId,
          isAnonymous: poll.isAnonymous,
        });
      }
    } else {
      
      const existingVote = await PollVote.findOne({
        pollId: new Types.ObjectId(pollId),
        userId: new Types.ObjectId(userId),
        optionId: new Types.ObjectId(data.optionId),
        isDeleted: false,
      });

      if (existingVote) {
        throw new AppError("You have already voted for this option", 400);
      }

      
      const userVoteCount = await PollVote.countDocuments({
        pollId: new Types.ObjectId(pollId),
        userId: new Types.ObjectId(userId),
        isDeleted: false,
      });

      if (userVoteCount >= poll.maxVotesPerUser) {
        throw new AppError(
          `You have reached the maximum number of votes (${poll.maxVotesPerUser}) for this poll`,
          400,
        );
      }

      
      await PollVote.create({
        pollId: new Types.ObjectId(pollId),
        userId: new Types.ObjectId(userId),
        optionId: new Types.ObjectId(data.optionId),
        propertyId: poll.propertyId,
        isAnonymous: poll.isAnonymous,
      });
    }

    
    const totalVotes = await PollVote.countDocuments({
      pollId: new Types.ObjectId(pollId),
      isDeleted: false,
    });
    poll.totalVotes = totalVotes;
    await poll.save();

    return {
      message: "Vote recorded successfully",
      pollId,
      optionId: data.optionId,
      totalVotes,
    };
  }

  
  private async checkVoterEligibility(
    poll: IPoll,
    userId: string,
  ): Promise<boolean> {
    const user = await User.findById(userId);
    if (!user) {
      return false;
    }

    switch (poll.allowedVoters) {
      case "all_tenants":
        return user.role === "tenant";

      case "property_tenants":
        if (user.role !== "tenant") return false;
        if (!poll.propertyId) return false;
        
        const booking = await Booking.findOne({
          property: poll.propertyId,
          tenant: new Types.ObjectId(userId),
          status: { $in: ["confirmed", "pending"] },
        });
        return !!booking;

      case "landlords_only":
        return user.role === "landlord";

      case "admin_only":
        return user.role === "admin" || user.role === "support";

      case "custom":
        if (!poll.customVoterIds || poll.customVoterIds.length === 0)
          return false;
        return poll.customVoterIds.some(
          (id) => id.toString() === userId,
        );

      default:
        return false;
    }
  }

  
  private async getVoteCounts(pollId: string): Promise<Record<string, number>> {
    const votes = await PollVote.aggregate([
      {
        $match: {
          pollId: new Types.ObjectId(pollId),
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: "$optionId",
          count: { $sum: 1 },
        },
      },
    ]);

    const counts: Record<string, number> = {};
    votes.forEach((vote) => {
      counts[vote._id.toString()] = vote.count;
    });

    return counts;
  }

  
  private async getUserVote(
    pollId: string,
    userId: string,
  ): Promise<{ optionId: string; votedAt: Date } | undefined> {
    const vote = await PollVote.findOne({
      pollId: new Types.ObjectId(pollId),
      userId: new Types.ObjectId(userId),
      isDeleted: false,
    }).sort({ votedAt: -1 }); 

    if (!vote) return undefined;

    return {
      optionId: vote.optionId.toString(),
      votedAt: vote.votedAt,
    };
  }

  
  private async handlePollClosure(poll: IPoll): Promise<void> {
    
    if (poll.pollType !== "maintenance_priority") {
      return;
    }

    
    const voteCounts = await this.getVoteCounts(poll._id.toString());

    if (Object.keys(voteCounts).length === 0) {
      return; 
    }

    
    let winningOptionId: string | null = null;
    let maxVotes = 0;

    for (const [optionId, count] of Object.entries(voteCounts)) {
      if (count > maxVotes) {
        maxVotes = count;
        winningOptionId = optionId;
      }
    }

    if (!winningOptionId) {
      return;
    }

    
    const winningOption = poll.options.find(
      (opt) => opt._id.toString() === winningOptionId,
    );

    if (!winningOption) {
      return;
    }

    
    
    
    const maintenanceRequestIdMatch = winningOption.text.match(
      /#(\w+)|ID[:\s]+(\w+)|(\w{24})/i,
    );

    
    
    const maintenanceRequest = await MaintenanceRequest.findOne({
      propertyId: poll.propertyId,
      title: { $regex: winningOption.text, $options: "i" },
      status: { $in: ["reported", "in_progress"] },
    });

    if (maintenanceRequest) {
      
      maintenanceRequest.priority = "urgent";
      await maintenanceRequest.save();

      console.log(
        `Poll ${poll._id} closed. Maintenance request ${maintenanceRequest._id} priority updated to urgent based on poll results.`,
      );
    } else if (maintenanceRequestIdMatch) {
      
      const extractedId = maintenanceRequestIdMatch[1] || maintenanceRequestIdMatch[2] || maintenanceRequestIdMatch[3];
      const maintenanceRequestById = await MaintenanceRequest.findById(extractedId);

      if (maintenanceRequestById && poll.propertyId &&
        maintenanceRequestById.propertyId.toString() === poll.propertyId.toString()) {
        maintenanceRequestById.priority = "urgent";
        await maintenanceRequestById.save();

        console.log(
          `Poll ${poll._id} closed. Maintenance request ${maintenanceRequestById._id} priority updated to urgent based on poll results.`,
        );
      }
    }
  }

  
  async closePoll(pollId: string, userId: string): Promise<IPoll> {
    const poll = await Poll.findById(pollId);
    if (!poll) {
      throw new AppError("Poll not found", 404);
    }

    
    const user = await User.findById(userId);
    if (
      poll.createdBy.toString() !== userId &&
      user?.role !== "admin" &&
      user?.role !== "support"
    ) {
      throw new AppError("You don't have permission to close this poll", 403);
    }

    poll.status = "closed";
    await poll.save();

    
    await this.handlePollClosure(poll);

    return poll;
  }
}

export const pollService = new PollService();

