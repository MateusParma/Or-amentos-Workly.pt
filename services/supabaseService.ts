
import type { QuoteData, TechnicalReportData, WarrantyData, UserSettings } from '../types';

// --- IMPLEMENTAÇÃO LOCAL (LOCALSTORAGE) ---
// Substitui a conexão com Supabase para garantir que o app funcione offline/sem configuração de backend.

// --- ORÇAMENTOS ---

export const fetchQuotes = async (): Promise<QuoteData[]> => {
  try {
    const data = localStorage.getItem('savedQuotes');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Erro ao ler orçamentos locais:", e);
    return [];
  }
};

export const saveQuoteToDb = async (quote: QuoteData) => {
  try {
    const quotes = await fetchQuotes();
    const index = quotes.findIndex(q => q.id === quote.id);
    
    if (index >= 0) {
        quotes[index] = quote;
    } else {
        // Adiciona no início
        quotes.unshift(quote);
    }
    
    localStorage.setItem('savedQuotes', JSON.stringify(quotes));
  } catch (e) {
    console.error("Erro ao salvar orçamento localmente:", e);
  }
};

export const deleteQuoteFromDb = async (id: string) => {
  try {
    const quotes = await fetchQuotes();
    const newQuotes = quotes.filter(q => q.id !== id);
    localStorage.setItem('savedQuotes', JSON.stringify(newQuotes));
  } catch (e) {
    console.error("Erro ao deletar orçamento localmente:", e);
  }
};

// --- LAUDOS ---

export const fetchReports = async (): Promise<TechnicalReportData[]> => {
  try {
    const data = localStorage.getItem('savedReports');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const saveReportToDb = async (report: TechnicalReportData) => {
  try {
    const reports = await fetchReports();
    const index = reports.findIndex(r => r.id === report.id);
    
    if (index >= 0) {
        reports[index] = report;
    } else {
        reports.unshift(report);
    }
    
    localStorage.setItem('savedReports', JSON.stringify(reports));
  } catch (e) {
    console.error("Erro ao salvar laudo localmente:", e);
  }
};

export const deleteReportFromDb = async (id: string) => {
  try {
    const reports = await fetchReports();
    const newReports = reports.filter(r => r.id !== id);
    localStorage.setItem('savedReports', JSON.stringify(newReports));
  } catch (e) {
    console.error("Erro ao deletar laudo localmente:", e);
  }
};

// --- GARANTIAS ---

export const fetchWarranties = async (): Promise<WarrantyData[]> => {
  try {
    const data = localStorage.getItem('savedWarranties');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const saveWarrantyToDb = async (warranty: WarrantyData) => {
  try {
    const warranties = await fetchWarranties();
    const index = warranties.findIndex(w => w.id === warranty.id);
    
    if (index >= 0) {
        warranties[index] = warranty;
    } else {
        warranties.unshift(warranty);
    }
    
    localStorage.setItem('savedWarranties', JSON.stringify(warranties));
  } catch (e) {
    console.error("Erro ao salvar garantia localmente:", e);
  }
};

export const deleteWarrantyFromDb = async (id: string) => {
  try {
    const warranties = await fetchWarranties();
    const newWarranties = warranties.filter(w => w.id !== id);
    localStorage.setItem('savedWarranties', JSON.stringify(newWarranties));
  } catch (e) {
    console.error("Erro ao deletar garantia localmente:", e);
  }
};

// --- CONFIGURAÇÕES ---

export const fetchSettings = async (): Promise<UserSettings | null> => {
  try {
    const data = localStorage.getItem('userSettings');
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
};

export const saveSettingsToDb = async (settings: UserSettings) => {
  try {
    localStorage.setItem('userSettings', JSON.stringify(settings));
  } catch (e) {
    console.error("Erro ao salvar configurações localmente:", e);
  }
};
