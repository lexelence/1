import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import { config } from './config';

// Define interfaces for our data models
export interface Assignee {
  Username: string;
  ChatID: string;
}

export interface Task {
  ID: string;
  Assignee: string;
  TaskText: string;
  Status: 'New' | 'Completed';
  CreatedAt: string;
  MessageLink: string;
}

class GoogleSheetsService {
  private doc: GoogleSpreadsheet;

  constructor() {
    const serviceAccountAuth = new JWT({
        email: config.google.serviceAccountEmail,
        key: config.google.privateKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    this.doc = new GoogleSpreadsheet(config.google.sheetId, serviceAccountAuth);
  }

  private async initialize() {
    await this.doc.loadInfo();
  }

  async getAssignees(): Promise<Assignee[]> {
    await this.initialize();
    const sheet = this.doc.sheetsByTitle['Assignees'];
    if (!sheet) {
      throw new Error('Assignees sheet not found');
    }
    const rows = await sheet.getRows();
    return rows.map(row => row.toObject() as Assignee);
  }

  async getAssigneeByUsername(username: string): Promise<Assignee | undefined> {
    const assignees = await this.getAssignees();
    return assignees.find(a => a.Username.toLowerCase() === username.toLowerCase());
  }

  async createTask(task: Omit<Task, 'Status' | 'CreatedAt'>): Promise<Task> {
    await this.initialize();
    const sheet = this.doc.sheetsByTitle['Tasks'];
     if (!sheet) {
      throw new Error('Tasks sheet not found');
    }
    const newTask: Task = {
      ...task,
      Status: 'New',
      CreatedAt: new Date().toISOString(),
    };
    await sheet.addRow(newTask);
    return newTask;
  }

  async findTaskById(id: string): Promise<{ row: any; task: Task } | undefined> {
    await this.initialize();
    const sheet = this.doc.sheetsByTitle['Tasks'];
     if (!sheet) {
      throw new Error('Tasks sheet not found');
    }
    const rows = await sheet.getRows();
    const rowIndex = rows.findIndex(row => row.get('ID') === id);
    if (rowIndex !== -1) {
      return { row: rows[rowIndex], task: rows[rowIndex].toObject() as Task };
    }
    return undefined;
  }

  async updateTaskStatus(id: string, status: 'Completed'): Promise<Task | undefined> {
    const result = await this.findTaskById(id);
    if (result) {
      result.row.set('Status', status);
      await result.row.save();
      return { ...result.task, Status: status };
    }
    return undefined;
  }
}

export const sheetsService = new GoogleSheetsService();
