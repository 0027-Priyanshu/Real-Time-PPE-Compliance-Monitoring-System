import { dashboardRepository } from './dashboard.repository.js';
import { storageService } from '../../integrations/supabase/storage.service.js';

export class DashboardService {
  async getOverview() {
    const stats = await dashboardRepository.getOverviewStats();

    return {
      stats: {
        totalEmployees: stats.totalEmployees,
        registeredCameras: stats.registeredCameras,
        workersDetectedToday: stats.workersDetectedToday,
        safeWorkers: stats.safeWorkers,
        unsafeWorkers: stats.unsafeWorkers,
        compliancePercentage: stats.compliancePercentage,
      },
      compliancePieChart: {
        labels: ['Safe (Full PPE)', 'Unsafe (Missing PPE)'],
        data: [stats.safeWorkers, stats.unsafeWorkers],
      },
      dailyViolationsBarChart: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
          { label: 'Helmet Violations', data: [4, 6, 2, 5, 3, 1, 2] },
          { label: 'Safety Vest Violations', data: [2, 4, 3, 1, 4, 2, 0] },
          { label: 'Safety Boots Violations', data: [1, 2, 0, 3, 1, 0, 1] },
        ],
      },
    };
  }

  async getRecentViolations(limit = 5) {
    const violations = await dashboardRepository.getRecentViolations(limit);
    return violations.map((v) => ({
      ...v,
      missingPPE: v.missingPPE ? [v.missingPPE] : ['Safety Gear'],
      snapshot: v.snapshot
        ? v.snapshot.startsWith('http')
          ? v.snapshot
          : storageService.getPublicUrl(v.snapshot)
        : null,
      timestamp: v.timestamp ? new Date(v.timestamp).toLocaleString() : '',
    }));
  }

  async getCameraStatus(limit = 10) {
    return dashboardRepository.getCameraStatusList(limit);
  }

  async getViolationTrends() {
    return dashboardRepository.getViolationTrends();
  }

  async getZoneStats() {
    return dashboardRepository.getZoneComplianceStats();
  }
}

export const dashboardService = new DashboardService();
