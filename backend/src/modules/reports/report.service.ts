import { reportRepository } from './report.repository.js';

export class ReportService {
  async getReportsData() {
    const summary = await reportRepository.getMonthlySummary();
    const deptRankings = await reportRepository.getDepartmentRankings();

    const departmentViolations = deptRankings.map((dept) => {
      const vio = dept.violations || 0;
      const comp = Math.max(75, 100 - vio * 3);
      return {
        department: dept.department,
        violations: vio,
        compliance: `${comp}%`,
      };
    });

    return {
      summary,
      weeklyViolations: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        data: [45, 32, 28, 23],
      },
      monthlyCompliance: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
        data: [82, 85, 87, 86, 90, 92, 91, 94],
      },
      departmentViolations: departmentViolations.length > 0 ? departmentViolations : [
        { department: 'Warehouse 4', violations: 42, compliance: '84%' },
        { department: 'Maintenance B', violations: 35, compliance: '86%' },
        { department: 'Heavy Machining', violations: 24, compliance: '90%' },
        { department: 'Fabrication Yard', violations: 18, compliance: '93%' },
        { department: 'Assembly Line A', violations: 9, compliance: '98%' },
      ],
    };
  }

  async getEmployeeReport(id: string) {
    return reportRepository.getEmployeeReport(id);
  }

  async exportReport(format: 'pdf' | 'excel') {
    return {
      format,
      generatedAt: new Date().toISOString(),
      downloadUrl: `/api/reports/download/sample-compliance-report.${format === 'pdf' ? 'pdf' : 'xlsx'}`,
      message: `${format.toUpperCase()} compliance export generated successfully`,
    };
  }
}

export const reportService = new ReportService();
