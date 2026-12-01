

import { ExpenseCategory } from "../expense/expense.interface";


export interface IDateRangeFilters {
  startDate?: Date;
  endDate?: Date;
  propertyId?: string;
  months?: number; 
}


export interface IMonthlyFinancialData {
  month: string; 
  monthLabel: string; 
  income: number; 
  expenses: number; 
  netProfit: number; 
}


export interface IFinancialSummary {
  
  totalIncome: number;
  totalExpenses: number;
  netProfit: number; 
  netProfitPercentage: number; 

  
  roi?: number; 

  
  monthlyBreakdown: IMonthlyFinancialData[];

  
  incomeBySource: {
    rent: number;
    securityDeposits: number;
    lateFees: number;
    other: number;
  };
  expensesByCategory: Record<ExpenseCategory, number>;

  
  propertyBreakdown: Array<{
    propertyId: string;
    propertyTitle: string;
    income: number;
    expenses: number;
    netProfit: number;
  }>;

  
  dateRange: {
    startDate: string;
    endDate: string;
  };

  
  metrics: {
    averageMonthlyIncome: number;
    averageMonthlyExpenses: number;
    averageMonthlyNetProfit: number;
    expenseToIncomeRatio: number; 
    profitMargin: number; 
  };
}

