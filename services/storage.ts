import AsyncStorage from '@react-native-async-storage/async-storage';
import { Report } from '@/types/report';

const REPORTS_KEY = 'mesh_reports';
const DEVICE_ID_KEY = 'device_id';
const SEEN_REPORTS_KEY = 'seen_reports';

export class StorageService {
  static async getDeviceId(): Promise<string> {
    let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  }

  static async getReports(): Promise<Report[]> {
    try {
      const data = await AsyncStorage.getItem(REPORTS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading reports:', error);
      return [];
    }
  }

  static async saveReport(report: Report): Promise<void> {
    try {
      const reports = await this.getReports();
      const existingIndex = reports.findIndex(r => r.id === report.id);

      if (existingIndex >= 0) {
        reports[existingIndex] = report;
      } else {
        reports.push(report);
      }

      await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
    } catch (error) {
      console.error('Error saving report:', error);
      throw error;
    }
  }

  static async saveReports(newReports: Report[]): Promise<void> {
    try {
      const existingReports = await this.getReports();
      const reportMap = new Map(existingReports.map(r => [r.id, r]));

      newReports.forEach(report => {
        const existing = reportMap.get(report.id);
        if (!existing || report.hopCount < existing.hopCount) {
          reportMap.set(report.id, report);
        }
      });

      const allReports = Array.from(reportMap.values());
      await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(allReports));
    } catch (error) {
      console.error('Error saving reports:', error);
      throw error;
    }
  }

  static async getSeenReportIds(): Promise<Set<string>> {
    try {
      const data = await AsyncStorage.getItem(SEEN_REPORTS_KEY);
      return new Set(data ? JSON.parse(data) : []);
    } catch (error) {
      console.error('Error loading seen reports:', error);
      return new Set();
    }
  }

  static async markReportAsSeen(reportId: string): Promise<void> {
    try {
      const seen = await this.getSeenReportIds();
      seen.add(reportId);
      await AsyncStorage.setItem(SEEN_REPORTS_KEY, JSON.stringify(Array.from(seen)));
    } catch (error) {
      console.error('Error marking report as seen:', error);
    }
  }

  static async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([REPORTS_KEY, SEEN_REPORTS_KEY]);
    } catch (error) {
      console.error('Error clearing data:', error);
    }
  }
}
