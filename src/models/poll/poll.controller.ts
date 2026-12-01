

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import {
  ICreatePollRequest,
  IUpdatePollRequest,
  IVoteRequest,
} from "./poll.interface";
import { pollService } from "./poll.service";

class PollController {
  
  createPoll = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const poll = await pollService.createPoll(
        userId.toString(),
        req.body as ICreatePollRequest,
      );

      sendResponse(res, 201, "Poll created successfully", poll);
    },
  );

  
  getPolls = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId?.toString();
      const filters = {
        propertyId: req.query.propertyId as string | undefined,
        pollType: req.query.pollType as string | undefined,
        status: req.query.status as string | undefined,
        createdBy: req.query.createdBy as string | undefined,
        page: req.query.page ? parseInt(req.query.page as string) : undefined,
        limit: req.query.limit
          ? parseInt(req.query.limit as string)
          : undefined,
      };

      const result = await pollService.getPolls(filters, userId);

      sendResponse(
        res,
        200,
        "Polls retrieved successfully",
        result.polls,
        {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          limit: result.limit,
        },
      );
    },
  );

  
  getPollById = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId?.toString();
      const poll = await pollService.getPollById(req.params.id, userId);

      sendResponse(res, 200, "Poll retrieved successfully", poll);
    },
  );

  
  updatePoll = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const poll = await pollService.updatePoll(
        req.params.id,
        userId.toString(),
        req.body as IUpdatePollRequest,
      );

      sendResponse(res, 200, "Poll updated successfully", poll);
    },
  );

  
  deletePoll = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      await pollService.deletePoll(req.params.id, userId.toString());

      sendResponse(res, 200, "Poll deleted successfully", null);
    },
  );

  
  voteOnPoll = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const result = await pollService.voteOnPoll(
        req.params.id,
        userId.toString(),
        req.body as IVoteRequest,
      );

      sendResponse(res, 200, result.message, result);
    },
  );

  
  closePoll = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      const poll = await pollService.closePoll(
        req.params.id,
        userId.toString(),
      );

      sendResponse(res, 200, "Poll closed successfully", poll);
    },
  );
}

export const pollController = new PollController();

