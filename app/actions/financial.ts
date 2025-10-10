"use server";

import {
  getDashboardData,
  markInsightAsRead as markInsightRead,
  type DashboardData
} from "@/lib/financial-data";

// Re-export DashboardData type
export type { DashboardData };

// Server action to get dashboard data
export async function getDashboardDataAction(userId: string): Promise<DashboardData> {
  try {
    return await getDashboardData(userId);
  } catch (error) {
    console.error("Failed to get dashboard data:", error);
    throw new Error("Failed to load dashboard data");
  }
}

// Server action to mark insight as read
export async function markInsightAsReadAction(insightId: string, userId: string): Promise<void> {
  try {
    await markInsightRead(insightId, userId);
  } catch (error) {
    console.error("Failed to mark insight as read:", error);
    throw new Error("Failed to mark insight as read");
  }
}