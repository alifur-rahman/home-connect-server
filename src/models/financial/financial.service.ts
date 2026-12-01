

import { AppError } from "../../shared/utils/AppError";
import { expenseService } from "../expense/expense.service";
import { paymentService } from "../payment/payment.service";
import {
  IDateRangeFilters,
  IFinancialSummary,
  IMonthlyFinancialData,
} from "./financial.interface";

class FinancialService {
  
  async getFinancialSummary(
    userId: string,
    role: "tenant" | "landlord" | "admin" | "support",
    filters: IDateRangeFilters
  ): Promise<IFinancialSummary> {
    
    let startDate: Date;
    let endDate: Date = new Date();

    if (filters.startDate && filters.endDate) {
      startDate = new Date(filters.startDate);
      endDate = new Date(filters.endDate);
    } else {
      
      const months = filters.months || 12;
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - months + 1);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
    }

    
    endDate.setHours(23, 59, 59, 999);

    
    const monthsDiff =
      (endDate.getFullYear() - startDate.getFullYear()) * 12 +
      (endDate.getMonth() - startDate.getMonth()) +
      1;
    const months = Math.max(1, Math.min(monthsDiff, 24)); 

    
    const monthlyPaymentData = await paymentService.getMonthlySummary(
      userId,
      role === "tenant" ? "tenant" : "landlord",
      months,
      startDate,
      endDate
    );

    
    const expenseSummary = await expenseService.getExpenseSummary(
      {
        propertyId: filters.propertyId,
        landlordId: role === "landlord" ? userId : undefined,
        startDate,
        endDate,
      },
      userId,
      role
    );

    
    const totalIncome = monthlyPaymentData.reduce(
      (sum, item) => sum + (item.totalPaid || 0),
      0
    );
    const totalExpenses = expenseSummary.totalExpenses || 0;
    const netProfit = totalIncome - totalExpenses;

    
    const netProfitPercentage =
      totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    
    const monthlyMap = new Map<string, IMonthlyFinancialData>();

    
    monthlyPaymentData.forEach((item) => {
      monthlyMap.set(item.month, {
        month: item.month,
        monthLabel: item.monthLabel,
        income: item.totalPaid || 0,
        expenses: 0,
        netProfit: item.totalPaid || 0,
      });
    });

    
    expenseSummary.monthlyBreakdown.forEach((item) => {
      const existing = monthlyMap.get(item.month);
      if (existing) {
        existing.expenses = item.total || 0;
        existing.netProfit = existing.income - existing.expenses;
      } else {
        monthlyMap.set(item.month, {
          month: item.month,
          monthLabel: item.monthLabel,
          income: 0,
          expenses: item.total || 0,
          netProfit: -(item.total || 0),
        });
      }
    });

    
    const monthlyBreakdown = Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );

    
    
    
    let incomeBySource = {
      rent: 0,
      securityDeposits: 0,
      lateFees: 0,
      other: 0,
    };

    
    
    monthlyPaymentData.forEach((item) => {
      incomeBySource.rent += item.totalPaid || 0; 
      incomeBySource.lateFees += item.totalLateFees || 0;
    });

    
    
    try {
      if (role === "landlord") {
        const landlordEarnings = await paymentService.getLandlordEarnings(userId);
        
        incomeBySource.securityDeposits = landlordEarnings.breakdown.securityDeposits || 0;
      }
    } catch (error) {
      
      console.warn("Could not fetch landlord earnings breakdown:", error);
    }

    
    const propertyBreakdown: Array<{
      propertyId: string;
      propertyTitle: string;
      income: number;
      expenses: number;
      netProfit: number;
    }> = [];

    
    
    
    const propertyExpenseMap = new Map<string, { title: string; total: number }>();
    expenseSummary.totalByProperty.forEach((item) => {
      propertyExpenseMap.set(item.propertyId, {
        title: item.propertyTitle,
        total: item.total,
      });
    });

    
    expenseSummary.totalByProperty.forEach((item) => {
      propertyBreakdown.push({
        propertyId: item.propertyId,
        propertyTitle: item.propertyTitle,
        income: 0, 
        expenses: item.total,
        netProfit: -item.total, 
      });
    });

    
    const validMonths = monthlyBreakdown.filter(
      (m) => m.income > 0 || m.expenses > 0
    ).length;
    const averageMonthlyIncome =
      validMonths > 0 ? totalIncome / validMonths : 0;
    const averageMonthlyExpenses =
      validMonths > 0 ? totalExpenses / validMonths : 0;
    const averageMonthlyNetProfit =
      validMonths > 0 ? netProfit / validMonths : 0;
    const expenseToIncomeRatio =
      totalIncome > 0 ? totalExpenses / totalIncome : 0;
    const profitMargin =
      totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    return {
      totalIncome,
      totalExpenses,
      netProfit,
      netProfitPercentage,
      monthlyBreakdown,
      incomeBySource,
      expensesByCategory: expenseSummary.totalByCategory,
      propertyBreakdown,
      dateRange: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      metrics: {
        averageMonthlyIncome,
        averageMonthlyExpenses,
        averageMonthlyNetProfit,
        expenseToIncomeRatio,
        profitMargin,
      },
    };
  }
}

export const financialService = new FinancialService();

