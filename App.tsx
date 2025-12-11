import React, { useState, useCallback, useEffect } from 'react';
import type { QuoteData, Currency, UserSettings, TechnicalReportData, WarrantyData } from './types';
import { QuoteInputForm } from './components/QuoteInputForm';
import { ReportInputForm } from './components/ReportInputForm';
import { WarrantyInputForm } from './components/WarrantyInputForm';
import { QuoteResult } from './components/QuoteResult';
import { TechnicalReport } from './components/TechnicalReport';
import { WarrantyResult } from './components/WarrantyResult';
import { LoadingSpinner } from './components/LoadingSpinner';
import { QuoteHistory } from './components/QuoteHistory';
import { generateQuote, generateDirectTechnicalReport, analyzeImageForReport, validateDescription, extractItemsFromImage, generateWarrantyTerm } from './services/geminiService';
import { HistoryIcon, PencilIcon, CogIcon, ClipboardDocumentIcon, CheckCircleIcon, GlobeIcon, SparklesIcon, ShieldCheckIcon, UploadIcon, ChatBubbleLeftRightIcon, ChevronDownIcon, ChevronUpIcon, CpuChipIcon, DownloadIcon, LinkIcon } from './components/AppIcons';
import { ClarificationPage } from './components/ClarificationPage';
import { ReviewExtractedDataPage } from './components/ReviewExtractedDataPage';
import { ConsultantPage } from './components/ConsultantPage';
import { 
  fetchQuotes, saveQuoteToDb, deleteQuoteFromDb, 
  fetchReports, saveReportToDb, deleteReportFromDb,
  fetchWarranties, saveWarrantyToDb, deleteWarrantyFromDb,
  fetchSettings, saveSettingsToDb
} from './services/supabaseService';

// Make jspdf and html2canvas available in the scope (for Report only mode)
declare const jspdf: any;
declare const html2canvas: any;

type Page = 'home' | 'form' | 'report-form' | 'warranty-form' | 'loading' | 'result' | 'report-view' | 'warranty-view' | 'history' | 'view' | 'settings' | 'clarification' | 'review-extraction' | 'consultant';

// VERSÃO DO APLICATIVO
const APP_VERSION = "vWorkly.1.0";

// URL DA LOGO WORKLY - Corrigida para raw direto sem redirecionamento blob
const WORKLY_LOGO_URL = "https://raw.githubusercontent.com/MateusParma/nexgenimages/main/Workly%20-%202.PNG";

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
};

const LandingPage: React.FC<{ onNavigate: (page: Page) => void }> = ({ onNavigate }) => {
    const [showTutorial, setShowTutorial] = useState(false);

    return (
        <div className="flex flex-col items-center justify-center py-12 animate-fade-in text-center">
            <div className="mb-8 transform hover:scale-105 transition duration-500">
                <img 
                    src={WORKLY_LOGO_URL} 
                    alt="Workly.pt" 
                    className="h-32 w-auto mb-4"
                    onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        e.currentTarget.parentElement!.innerHTML = '<h1 class="text-4xl font-bold text-primary">Workly.pt</h1>';
                    }}
                />
            </div>
            
            <h2 className="text-xl font-medium text-gray-500 mb-6">Ferramenta de Orçamentos Inteligente</h2>
            
            <p className="text-lg text-gray-600 max-w-2xl mb-8 leading-relaxed">
                Crie orçamentos detalhados, laudos técnicos e termos de garantia profissionais em segundos utilizando a IA da Workly.
            </p>

            {/* BOTÃO E SEÇÃO "COMO FUNCIONA" */}
            <div className="w-full max-w-5xl mb-12">
                <button 
                    onClick={() => setShowTutorial(!showTutorial)}
                    className="flex items-center justify-center mx-auto text-primary font-bold hover:text-secondary transition bg-orange-50 px-6 py-2 rounded-full mb-4 border border-orange-100 hover:border-orange-200"
                >
                    {showTutorial ? 'Ocultar Explicação' : 'Como Funciona?'}
                    {showTutorial ? <ChevronUpIcon className="h-5 w-5 ml-2" /> : <ChevronDownIcon className="h-5 w-5 ml-2" />}
                </button>

                {showTutorial && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-fade-in">
                        <div className="flex flex-col items-center p-2">
                            <div className="h-12 w-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-3">
                                <PencilIcon className="h-6 w-6" />
                            </div>
                            <h3 className="font-bold text-gray-800">1. Insira os Dados</h3>
                            <p className="text-sm text-gray-500 mt-1">Descreva o serviço ou envie uma foto do seu rascunho de papel.</p>
                        </div>
                        
                        <div className="flex flex-col items-center p-2">
                            <div className="h-12 w-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mb-3">
                                <LinkIcon className="h-6 w-6" />
                            </div>
                            <h3 className="font-bold text-gray-800">2. Fluxo Conectado</h3>
                            <p className="text-sm text-gray-500 mt-1">Gere Laudos e Garantias direto do Orçamento. A IA reaproveita os dados automaticamente.</p>
                        </div>

                        <div className="flex flex-col items-center p-2">
                            <div className="h-12 w-12 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mb-3">
                                <CpuChipIcon className="h-6 w-6" />
                            </div>
                            <h3 className="font-bold text-gray-800">3. A Magia da IA</h3>
                            <p className="text-sm text-gray-500 mt-1">Nossa IA pesquisa preços, redige textos técnicos e formata tudo para você.</p>
                        </div>

                        <div className="flex flex-col items-center p-2">
                            <div className="h-12 w-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-3">
                                <DownloadIcon className="h-6 w-6" />
                            </div>
                            <h3 className="font-bold text-gray-800">4. Baixe o PDF</h3>
                            <p className="text-sm text-gray-500 mt-1">O documento sai pronto com seu logo. Revise, salve e envie ao cliente.</p>
                        </div>
                    </div>
                )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl px-4">
                <button 
                    onClick={() => onNavigate('form')}
                    className="flex flex-col items-center justify-center p-8 bg-white border-2 border-primary rounded-xl shadow-sm hover:shadow-xl hover:bg-orange-50 transition group transform hover:-translate-y-1"
                >
                    <div className="bg-orange-100 p-4 rounded-full mb-4 group-hover:bg-white transition">
                        <PencilIcon className="h-10 w-10 text-primary" />
                    </div>
                    <span className="text-xl font-bold text-gray-800 group-hover:text-primary">Novo Orçamento</span>
                    <span className="text-sm text-gray-500 mt-2">Gerar cotação de serviços</span>
                </button>

                <button 
                    onClick={() => onNavigate('report-form')}
                    className="flex flex-col items-center justify-center p-8 bg-white border-2 border-gray-200 rounded-xl shadow-sm hover:shadow-xl hover:border-secondary hover:bg-gray-50 transition group transform hover:-translate-y-1"
                >
                    <div className="bg-gray-100 p-4 rounded-full mb-4 group-hover:bg-white transition">
                        <ClipboardDocumentIcon className="h-10 w-10 text-gray-600 group-hover:text-secondary" />
                    </div>
                    <span className="text-xl font-bold text-gray-800 group-hover:text-secondary">Novo Laudo</span>
                    <span className="text-sm text-gray-500 mt-2">Relatório técnico pericial</span>
                </button>

                <button 
                    onClick={() => onNavigate('warranty-form')}
                    className="flex flex-col items-center justify-center p-8 bg-white border-2 border-gray-200 rounded-xl shadow-sm hover:shadow-xl hover:border-gray-400 hover:bg-gray-50 transition group transform hover:-translate-y-1"
                >
                    <div className="bg-gray-100 p-4 rounded-full mb-4 group-hover:bg-white transition">
                        <ShieldCheckIcon className="h-10 w-10 text-gray-600" />
                    </div>
                    <span className="text-xl font-bold text-gray-800 group-hover:text-gray-900">Termo de Garantia</span>
                    <span className="text-sm text-gray-500 mt-2">Documento formal com IA</span>
                </button>
            </div>

            {/* Novo Botão Consultor na Landing */}
            <div className="mt-8 w-full max-w-4xl px-4">
                <button 
                    onClick={() => onNavigate('consultant')}
                    className="w-full flex items-center justify-center p-4 bg-gradient-to-r from-gray-800 to-gray-900 text-white rounded-xl shadow-md hover:shadow-lg transition transform hover:-translate-y-0.5 group"
                >
                     <ChatBubbleLeftRightIcon className="h-6 w-6 mr-3 text-orange-300 group-hover:text-white transition" />
                     <div className="text-left">
                         <span className="block font-bold text-lg">Consultor Empresarial IA</span>
                         <span className="block text-xs text-gray-400">Tire dúvidas sobre Leis PT, Contabilidade e Negócios</span>
                     </div>
                </button>
            </div>
        </div>
    );
};

const UserSettingsForm: React.FC<{ settings: UserSettings; onSave: (newSettings: UserSettings) => void; }> = ({ settings, onSave }) => {
    const [localSettings, setLocalSettings] = useState<UserSettings>(settings);
    const [isSaving, setIsSaving] = useState(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setLocalSettings(prev => ({ ...prev, [name]: value }));
    };

    const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        try {
          const base64Logo = await fileToBase64(file);
          setLocalSettings(prev => ({ ...prev, companyLogo: base64Logo }));
        } catch (error) {
          console.error("Error converting file to base64", error);
          alert("Não foi possível carregar a imagem.");
        }
      }
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSaving(true);
      await onSave(localSettings);
      setIsSaving(false);
      alert("Perfil da empresa atualizado!");
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in max-w-2xl mx-auto">
        <div className="flex flex-col gap-2 text-center mb-6">
             <h2 className="text-2xl font-bold text-gray-800">Dados da Sua Empresa</h2>
             <p className="text-sm text-gray-500">Estas informações aparecerão no cabeçalho de todos os seus orçamentos e documentos.</p>
        </div>
        
        <div className="space-y-6 bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
          
          {/* Logo Upload Section */}
          <div className="flex flex-col items-center justify-center mb-6 pb-6 border-b border-gray-100">
                <div className="relative group cursor-pointer">
                    <label htmlFor="logo-upload" className="cursor-pointer">
                        {localSettings.companyLogo ? (
                            <img src={localSettings.companyLogo} alt="Logo Atual" className="h-32 w-32 object-contain rounded-lg bg-white border border-gray-200 p-2 shadow-sm hover:opacity-75 transition" />
                        ) : (
                            <div className="h-32 w-32 bg-gray-50 rounded-lg flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-300 hover:border-primary hover:text-primary transition">
                                <UploadIcon className="h-8 w-8 mb-2" />
                                <span className="text-xs font-bold uppercase">Logo</span>
                            </div>
                        )}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                            <span className="bg-black/50 text-white text-xs font-bold px-2 py-1 rounded">Alterar</span>
                        </div>
                    </label>
                    <input id="logo-upload" name="logo-upload" type="file" className="sr-only" accept="image/*" onChange={handleLogoChange} />
                </div>
                <p className="text-xs text-gray-400 mt-3">Clique na imagem para alterar o logotipo.</p>
          </div>

          <div className="grid grid-cols-1 gap-5">
            <div>
                <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 mb-1">Nome da Empresa</label>
                <input type="text" id="companyName" name="companyName" value={localSettings.companyName} onChange={handleInputChange} className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-primary focus:border-primary transition" placeholder="Ex: Minha Empresa Lda." />
            </div>
            <div>
                <label htmlFor="companySlogan" className="block text-sm font-medium text-gray-700 mb-1">Slogan / Área de Atuação</label>
                <input type="text" id="companySlogan" name="companySlogan" value={localSettings.companySlogan || ''} onChange={handleInputChange} className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-primary focus:border-primary transition" placeholder="Ex: Soluções em Construção Civil" />
            </div>
            <div>
                <label htmlFor="companyAddress" className="block text-sm font-medium text-gray-700 mb-1">Endereço Completo</label>
                <input type="text" id="companyAddress" name="companyAddress" value={localSettings.companyAddress} onChange={handleInputChange} className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-primary focus:border-primary transition" placeholder="Rua Principal, 123 - Lisboa" />
            </div>
            <div>
                <label htmlFor="companyTaxId" className="block text-sm font-medium text-gray-700 mb-1">NIF / Contribuinte</label>
                <input type="text" id="companyTaxId" name="companyTaxId" value={localSettings.companyTaxId} onChange={handleInputChange} className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-primary focus:border-primary transition" placeholder="000 000 000" />
            </div>
          </div>
        </div>

        <button type="submit" disabled={isSaving} className="w-full flex justify-center items-center py-4 px-4 border border-transparent rounded-xl shadow-lg text-lg font-bold text-white bg-primary hover:bg-secondary disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition transform hover:-translate-y-0.5">
          {isSaving ? 'Salvando...' : 'Salvar Perfil'}
        </button>
      </form>
    );
};

const App: React.FC = () => {
  const [page, setPage] = useState<Page>('home');
  const [currentQuote, setCurrentQuote] = useState<QuoteData | null>(null);
  const [currentReport, setCurrentReport] = useState<TechnicalReportData | null>(null);
  const [currentWarranty, setCurrentWarranty] = useState<WarrantyData | null>(null);
  
  const [currentImages, setCurrentImages] = useState<File[]>([]); 
  const [currentImagePreviews, setCurrentImagePreviews] = useState<string[]>([]); 
  
  const [savedQuotes, setSavedQuotes] = useState<QuoteData[]>([]);
  const [savedReports, setSavedReports] = useState<TechnicalReportData[]>([]);
  const [savedWarranties, setSavedWarranties] = useState<WarrantyData[]>([]);
  
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [error, setError] = useState<string | null>(null);
  const [isPrintingReport, setIsPrintingReport] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const [clarificationState, setClarificationState] = useState<{
      questions: string[];
      pendingType: 'quote' | 'report';
      pendingArgs: any;
  }>({ questions: [], pendingType: 'quote', pendingArgs: null });
  
  const [extractionState, setExtractionState] = useState<{
      extractedItems: string[];
      imagePreview: string | null;
      origin: 'quote' | 'report';
      pendingData: any;
  } | null>(null);

  // Default state initialized as empty for generic Workly user
  const [userSettings, setUserSettings] = useState<UserSettings>({
        companyName: 'Sua Empresa Aqui',
        companySlogan: 'Seu slogan ou área de atuação',
        companyAddress: 'Seu Endereço Completo',
        companyTaxId: '000000000',
        companyLogo: '',
  });

  const reportRef = React.useRef<HTMLDivElement>(null);

  // LOAD DATA FROM LOCAL STORAGE ON MOUNT
  useEffect(() => {
    const loadData = async () => {
      setLoadingData(true);
      try {
        const [quotes, reports, warranties, settings] = await Promise.all([
          fetchQuotes(),
          fetchReports(),
          fetchWarranties(),
          fetchSettings()
        ]);
        
        setSavedQuotes(quotes);
        setSavedReports(reports);
        setSavedWarranties(warranties);
        if (settings) {
            setUserSettings(settings);
        }
      } catch (e) {
        console.error("Erro ao carregar dados locais:", e);
        setError("Não foi possível carregar os dados salvos.");
      } finally {
        setLoadingData(false);
      }
    };
    loadData();
  }, []);

  const getNextCode = useCallback((prefix: string, items: Array<{ code?: string }>) => {
      let maxNum = 0;
      items.forEach(item => {
          if (item.code && item.code.startsWith(prefix)) {
              const parts = item.code.split('-');
              const num = parseInt(parts[1], 10);
              if (!isNaN(num) && num > maxNum) {
                  maxNum = num;
              }
          }
      });
      return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
  }, []);

  const handleClarificationConfirm = (answer: string) => {
      const { pendingType, pendingArgs } = clarificationState;
      setPage('loading'); 

      if (pendingType === 'quote') {
          const newDesc = `${pendingArgs.description}. Detalhe adicional do cliente: ${answer}`;
          handleGenerateQuote(newDesc, pendingArgs.city, pendingArgs.images, pendingArgs.selectedCurrency, pendingArgs.clientName, pendingArgs.clientAddress, pendingArgs.clientContact, pendingArgs.includeDescriptions, true);
      } else {
           const newDesc = `${pendingArgs.description}. Detalhe adicional: ${answer}`;
           handleGenerateDirectReport(newDesc, pendingArgs.equipment, pendingArgs.images, pendingArgs.clientName, pendingArgs.clientAddress, pendingArgs.clientNif, pendingArgs.clientContact, pendingArgs.interestedParty, pendingArgs.technician, true);
      }
  };

  const handleClarificationCancel = () => {
      setPage(clarificationState.pendingType === 'quote' ? 'form' : 'report-form');
  };

  const handleScanImage = async (file: File, currentData: any) => {
    setPage('loading');
    try {
        const preview = await fileToBase64(file);
        const items = await extractItemsFromImage(file);
        
        setExtractionState({
            extractedItems: items,
            imagePreview: preview,
            origin: page === 'form' ? 'quote' : 'report',
            pendingData: currentData
        });
        setPage('review-extraction');
    } catch (e) {
        setError("Erro ao processar imagem: " + (e instanceof Error ? e.message : String(e)));
        setPage(page); 
    }
  };

  const handleExtractionConfirm = (confirmedItems: string[]) => {
      if (!extractionState) return;
      
      const { origin, pendingData } = extractionState;
      const itemsText = confirmedItems.join('; ');
      const fullDescription = pendingData.description 
        ? `${pendingData.description}\n\nItens identificados na digitalização: ${itemsText}` 
        : `Itens identificados na digitalização: ${itemsText}`;

      setPage('loading');

      if (origin === 'quote') {
          handleGenerateQuote(
              fullDescription, 
              pendingData.city, 
              pendingData.images, 
              pendingData.currency, 
              pendingData.clientName, 
              pendingData.clientAddress, 
              pendingData.clientContact,
              pendingData.includeDescriptions
          );
      } else {
          handleGenerateDirectReport(
              fullDescription, 
              pendingData.equipment, 
              pendingData.images, 
              pendingData.clientName, 
              pendingData.clientAddress, 
              pendingData.clientNif, 
              pendingData.clientContact, 
              pendingData.interestedParty, 
              pendingData.technician
          );
      }
  };

  const handleExtractionCancel = () => {
      if (!extractionState) return;
      setPage(extractionState.origin === 'quote' ? 'form' : 'report-form');
  };

  const handleGenerateQuote = useCallback(async (description: string, city: string, images: File[], selectedCurrency: Currency, clientName: string, clientAddress: string, clientContact: string, includeDescriptions: boolean, skipValidation = false) => {
    setPage('loading');
    setError(null);
    
    if (!skipValidation) {
        const validation = await validateDescription(description);
        if (!validation.isValid && validation.questions && validation.questions.length > 0) {
            setClarificationState({
                questions: validation.questions,
                pendingType: 'quote',
                pendingArgs: { description, city, images, selectedCurrency, clientName, clientAddress, clientContact, includeDescriptions }
            });
            setPage('clarification'); 
            return; 
        }
    }

    setCurrency(selectedCurrency);
    setCurrentImages(images); 
    try {
      const result = await generateQuote(description, city, images, selectedCurrency, clientName, includeDescriptions);
      
      const nextCode = getNextCode('ORC', savedQuotes);
      const uniqueId = crypto.randomUUID(); // Usando UUID para compatibilidade

      const newQuote: QuoteData = {
          ...result,
          id: uniqueId,
          code: nextCode,
          date: new Date().toISOString(),
          clientName, clientAddress, clientContact,
          executionTime: result.executionTime,
          paymentTerms: result.paymentTerms,
          status: 'pending' 
      }
      setCurrentQuote(newQuote);
      
      // Salva no DB e atualiza estado local
      await saveQuoteToDb(newQuote);
      setSavedQuotes(prev => [newQuote, ...prev]);
      
      setPage('result');
    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'Ocorreu um erro desconhecido.';
      setError(`Falha ao gerar o orçamento: ${errorMessage}`);
      setPage('form');
    }
  }, [savedQuotes, getNextCode]);
  
  const handleGenerateDirectReport = useCallback(async (description: string, equipment: string, images: File[], clientName: string, clientAddress: string, clientNif: string, clientContact: string, interestedParty: string, technician: string, skipValidation = false) => {
      setPage('loading');
      setError(null);
      
      if (!skipValidation) {
          const validation = await validateDescription(description);
          if (!validation.isValid && validation.questions && validation.questions.length > 0) {
              setClarificationState({
                  questions: validation.questions,
                  pendingType: 'report',
                  pendingArgs: { description, equipment, images, clientName, clientAddress, clientNif, clientContact, interestedParty, technician }
              });
              setPage('clarification'); 
              return;
          }
      }

      setCurrentImages(images);
      
      let base64Images: string[] = [];
      try {
          base64Images = await Promise.all(images.map(fileToBase64));
      } catch (err) {
          console.error("Failed to convert images", err);
      }
      setCurrentImagePreviews(base64Images);

      try {
          const result = await generateDirectTechnicalReport(
              description, 
              equipment, 
              images, 
              clientName, 
              clientAddress, 
              clientNif,
              clientContact,
              interestedParty,
              technician,
              userSettings.companyName
          );
          
          const nextCode = getNextCode('REL', savedReports);
          const uniqueId = crypto.randomUUID();
          
          const newReport: TechnicalReportData = {
              ...result,
              id: uniqueId,
              code: nextCode,
              images: base64Images 
          };

          setCurrentReport(newReport);
          await saveReportToDb(newReport);
          setSavedReports(prev => [newReport, ...prev]);
          
          setPage('report-view');
      } catch (e) {
          console.error(e);
          const errorMessage = e instanceof Error ? e.message : 'Ocorreu um erro desconhecido.';
          setError(`Falha ao gerar o laudo técnico: ${errorMessage}`);
          setPage('report-form');
      }
  }, [userSettings.companyName, savedReports, getNextCode]);

  const handleGenerateWarranty = async (clientName: string, clientNif: string, clientAddress: string, serviceDescription: string) => {
      setPage('loading');
      setError(null);
      try {
          const result = await generateWarrantyTerm(clientName, clientNif, clientAddress, serviceDescription, userSettings.companyName);
          
          const nextCode = getNextCode('GAR', savedWarranties);
          const uniqueId = crypto.randomUUID();

          const newWarranty: WarrantyData = {
              ...result,
              id: uniqueId,
              code: nextCode
          };

          setCurrentWarranty(newWarranty);
          await saveWarrantyToDb(newWarranty);
          setSavedWarranties(prev => [newWarranty, ...prev]);
          
          setPage('warranty-view');
      } catch (e) {
          console.error(e);
          setError("Falha ao gerar termo de garantia.");
          setPage('warranty-form');
      }
  };

  const handleGenerateWarrantyFromQuote = useCallback(async (quote: QuoteData) => {
      setPage('loading');
      try {
          const nextCode = getNextCode('GAR', savedWarranties);
          const uniqueId = crypto.randomUUID();
          
          const serviceDescLower = (quote.summary || quote.title).toLowerCase();
          const isDesentupimento = serviceDescLower.includes('desentupimento') || serviceDescLower.includes('obstrução') || serviceDescLower.includes('entupimento');
          const warrantyPeriod = isDesentupimento ? "30 (trinta) dias" : "12 (doze) meses";

          const newWarranty: WarrantyData = {
              id: uniqueId,
              code: nextCode,
              clientName: quote.clientName,
              clientNif: "", 
              clientAddress: quote.clientAddress,
              serviceDescription: quote.title + " - " + quote.summary,
              startDate: new Date().toLocaleDateString('pt-PT'),
              warrantyPeriod: warrantyPeriod,
              terms: [
                  "A presente garantia é válida a partir da data de conclusão e aceitação do serviço.",
                  "Cobre defeitos de mão de obra e materiais fornecidos pela empresa.",
                  "Para acionar a garantia, o cliente deverá notificar por escrito descrevendo a anomalia."
              ],
              exclusions: "Danos causados por mau uso, intervenção de terceiros, catástrofes naturais ou desgaste natural dos materiais."
          };

          setCurrentWarranty(newWarranty);
          await saveWarrantyToDb(newWarranty);
          setSavedWarranties(prev => [newWarranty, ...prev]);
          setPage('warranty-view');
      } catch (e) {
          console.error(e);
          setError("Erro ao gerar garantia a partir do orçamento.");
          setPage('result');
      }
  }, [savedWarranties, getNextCode]);

  const handleGoHome = useCallback(() => {
      setPage('home');
      setCurrentQuote(null);
      setCurrentReport(null);
      setCurrentWarranty(null);
      setError(null);
  }, []);

  const handleReset = useCallback(() => {
    setPage('form');
    setCurrentQuote(null);
    setCurrentReport(null);
    setCurrentWarranty(null);
    setCurrentImages([]);
    setCurrentImagePreviews([]);
    setError(null);
  }, []);
  
  const handleResetReport = useCallback(() => {
      setPage('report-form');
      setCurrentReport(null);
      setCurrentWarranty(null);
      setCurrentImages([]);
      setCurrentImagePreviews([]);
      setError(null);
  }, []);

  const handleResetWarranty = useCallback(() => {
      setPage('warranty-form');
      setCurrentWarranty(null);
      setError(null);
  }, []);

  const handleSaveQuote = useCallback((finalQuote: QuoteData) => {
      saveQuoteToDb(finalQuote).then(() => setPage('history'));
  }, []);

  const handleAutoSaveQuote = useCallback((updatedQuote: QuoteData) => {
      setSavedQuotes(prev => prev.map(q => q.id === updatedQuote.id ? updatedQuote : q));
      saveQuoteToDb(updatedQuote); 
  }, []);
  
  const handleUpdateQuoteStatus = useCallback((id: string, status: 'pending' | 'accepted' | 'rejected') => {
      const quoteToUpdate = savedQuotes.find(q => q.id === id);
      if (quoteToUpdate) {
          const updated = { ...quoteToUpdate, status };
          setSavedQuotes(prev => prev.map(q => q.id === id ? updated : q));
          saveQuoteToDb(updated);
      }
  }, [savedQuotes]);

  const handleSaveReport = useCallback(async () => {
      if (currentReport) {
          await saveReportToDb(currentReport);
      }
      alert('Laudo salvo com sucesso!');
      setPage('history');
  }, [currentReport]);

  const handleAutoSaveReport = useCallback((updatedReport: TechnicalReportData) => {
      setCurrentReport(updatedReport); 
      if (updatedReport.id) {
          setSavedReports(prev => prev.map(r => r.id === updatedReport.id ? updatedReport : r));
          saveReportToDb(updatedReport);
      }
  }, []);

  const handleAutoSaveWarranty = useCallback((updatedWarranty: WarrantyData) => {
      setCurrentWarranty(updatedWarranty);
      if (updatedWarranty.id) {
          setSavedWarranties(prev => prev.map(w => w.id === updatedWarranty.id ? updatedWarranty : w));
          saveWarrantyToDb(updatedWarranty);
      }
  }, []);

  const handleReportGeneratedFromQuote = useCallback(async (report: TechnicalReportData) => {
      let finalCode = report.code;
      
      if (report.relatedQuoteCode) {
          const quoteNum = report.relatedQuoteCode.split('-')[1];
          if (quoteNum) {
              finalCode = `LAU-${quoteNum}`;
          }
      }
      
      if (!finalCode) {
          finalCode = getNextCode('LAU', savedReports);
      }

      const uniqueId = report.id || crypto.randomUUID();
      
      const finalReport = { ...report, id: uniqueId, code: finalCode };
      
      setCurrentReport(finalReport);
      await saveReportToDb(finalReport);
      setSavedReports(prev => [finalReport, ...prev]);
  }, [savedReports, getNextCode]);


  const handleUpdateQuote = useCallback((updatedQuote: QuoteData) => {
    setSavedQuotes(prev => prev.map(q => q.id === updatedQuote.id ? updatedQuote : q));
    saveQuoteToDb(updatedQuote);
    setPage('history');
  }, []);
  
  const handleSaveSettings = useCallback(async (newSettings: UserSettings) => {
    setUserSettings(newSettings);
    await saveSettingsToDb(newSettings);
  }, []);

  const handleDeleteQuote = useCallback(async (id: string) => {
    if (window.confirm('Tem certeza que deseja deletar este orçamento?')) {
        setSavedQuotes(prev => prev.filter(quote => quote.id !== id));
        await deleteQuoteFromDb(id);
    }
  }, []);

  const handleDeleteReport = useCallback(async (id: string) => {
      if (window.confirm('Tem certeza que deseja deletar este laudo?')) {
          setSavedReports(prev => prev.filter(r => r.id !== id));
          await deleteReportFromDb(id);
      }
  }, []);

  const handleDeleteWarranty = useCallback(async (id: string) => {
      if (window.confirm('Tem certeza que deseja deletar este termo de garantia?')) {
          setSavedWarranties(prev => prev.filter(w => w.id !== id));
          await deleteWarrantyFromDb(id);
      }
  }, []);

  const handleViewQuote = useCallback((id: string) => {
    const quoteToView = savedQuotes.find(q => q.id === id);
    if (quoteToView) {
        setCurrentQuote(quoteToView);
        setCurrentImages([]); 
        setPage('view');
    }
  }, [savedQuotes]);

  const handleViewReport = useCallback((id: string) => {
      const reportToView = savedReports.find(r => r.id === id);
      if (reportToView) {
          setCurrentReport(reportToView);
          if (reportToView.images) {
              setCurrentImagePreviews(reportToView.images);
          } else {
              setCurrentImagePreviews([]);
          }
          setPage('report-view');
      }
  }, [savedReports]);

  const handleViewWarranty = useCallback((id: string) => {
      const warrantyToView = savedWarranties.find(w => w.id === id);
      if (warrantyToView) {
          setCurrentWarranty(warrantyToView);
          setPage('warranty-view');
      }
  }, [savedWarranties]);

  const handleAddImageToReport = async (file: File) => {
      try {
          const base64 = await fileToBase64(file);
          setCurrentImagePreviews(prev => [...prev, base64]);
          
          if (currentImages.length > 0) {
              setCurrentImages(prev => [...prev, file]);
          }
      } catch (err) {
          console.error("Error processing image", err);
      }
  };

  const handleRemoveImageFromReport = (index: number) => {
      const newPreviews = currentImagePreviews.filter((_, i) => i !== index);
      setCurrentImagePreviews(newPreviews);
      
      if (currentImages.length > index) {
           setCurrentImages(prev => prev.filter((_, i) => i !== index));
      }
      
      if (currentReport) {
           const newPhotoAnalysis = currentReport.photoAnalysis.filter(p => p.photoIndex !== index)
            .map(p => ({...p, photoIndex: p.photoIndex > index ? p.photoIndex - 1 : p.photoIndex}));
           
           const updatedReport = {
               ...currentReport, 
               photoAnalysis: newPhotoAnalysis,
               images: newPreviews 
           };
           handleAutoSaveReport(updatedReport);
      }
  };
  
  const handleAutoDescribeImage = async (index: number) => {
      let fileToAnalyze: File | undefined = currentImages[index];
      
      if (!fileToAnalyze) {
           const base64 = currentImagePreviews[index];
           if (base64) {
               try {
                   const res = await fetch(base64);
                   const blob = await res.blob();
                   fileToAnalyze = new File([blob], "image.jpg", { type: "image/jpeg" });
               } catch (e) {
                   console.error("Failed to rebuild file from base64", e);
               }
           }
      }

      if (!fileToAnalyze) return null;

      try {
          const analysis = await analyzeImageForReport(fileToAnalyze);
          return analysis;
      } catch (e) {
          console.error("Error describing image", e);
          return null;
      }
  };

  const handleDownloadReportPdf = useCallback(async () => {
      setIsPrintingReport(true);
      
      setTimeout(async () => {
        if (reportRef.current) {
             const input = reportRef.current;
             
            const originalWidth = input.style.width;
            const originalMinWidth = input.style.minWidth;
            
            input.style.width = '800px';
            input.style.minWidth = '800px';

            const { jsPDF } = jspdf;
            const pdf = new jsPDF('p', 'mm', 'a4');
            const margin = 10;
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const usableWidth = pdfWidth - margin * 2;
            
            const sections = Array.from(input.querySelectorAll('.pdf-section')) as HTMLElement[];
            
            let cursorY = margin;

            const canvasOptions = {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                windowWidth: 1200,
            };

            for (const section of sections) {
              if (section.classList.contains('break-before-page')) {
                 if (cursorY > margin) {
                     pdf.addPage();
                     cursorY = margin;
                 }
              }

              const canvas = await html2canvas(section, canvasOptions);
              const imgData = canvas.toDataURL('image/png');
              const imgWidth = canvas.width;
              const imgHeight = canvas.height;
              
              const ratio = usableWidth / imgWidth;
              const pdfImageHeight = imgHeight * ratio;

              if (cursorY + pdfImageHeight > pdfHeight - margin) {
                pdf.addPage();
                cursorY = margin;
              }

              pdf.addImage(imgData, 'PNG', margin, cursorY, usableWidth, pdfImageHeight);
              cursorY += pdfImageHeight + 7; // Spacing of 7mm
            }
            
            input.style.width = originalWidth;
            input.style.minWidth = originalMinWidth;

            pdf.save(`${currentReport?.code || 'laudo'}_${currentReport?.clientInfo.name.replace(/\s/g, '_')}.pdf`);
            setIsPrintingReport(false);
        }
      }, 800);
  }, [currentReport]);


  const renderContent = () => {
    if (loadingData) return <LoadingSpinner />;
    
    switch (page) {
      case 'home':
          return <LandingPage onNavigate={setPage} />;
      case 'loading':
        return <LoadingSpinner />;
      case 'consultant':
          return <ConsultantPage userSettings={userSettings} />;
      case 'clarification':
        return (
            <ClarificationPage 
                questions={clarificationState.questions}
                onConfirm={handleClarificationConfirm}
                onCancel={handleClarificationCancel}
            />
        );
      case 'review-extraction':
          return extractionState ? (
              <ReviewExtractedDataPage
                  imagePreview={extractionState.imagePreview}
                  initialItems={extractionState.extractedItems}
                  onConfirm={handleExtractionConfirm}
                  onCancel={handleExtractionCancel}
                  mode={extractionState.origin}
              />
          ) : null;
      case 'result':
      case 'view':
        return currentQuote ? (
          <QuoteResult
            key={currentQuote.id}
            quote={currentQuote} 
            userSettings={userSettings}
            images={currentImages} 
            onReset={handleReset} 
            onSaveOrUpdate={page === 'result' ? handleSaveQuote : handleUpdateQuote}
            onAutoSave={handleAutoSaveQuote}
            isViewingSaved={page === 'view'}
            onReportGenerated={handleReportGeneratedFromQuote}
            onReportUpdate={handleAutoSaveReport} 
            onGenerateWarranty={handleGenerateWarrantyFromQuote} 
          />
        ) : null;
      case 'report-form':
        return <ReportInputForm onSubmit={handleGenerateDirectReport} onScanImage={handleScanImage} isLoading={false} />;
      case 'report-view':
        return currentReport ? (
             <div className="animate-fade-in">
                 <div className="flex justify-end mb-4 gap-2 flex-wrap">
                     <button onClick={handleResetReport} className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition">Novo Laudo</button>
                     <button onClick={handleSaveReport} className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md shadow-sm transition flex items-center">
                        <CheckCircleIcon className="h-4 w-4 mr-2" />
                        Salvar e Sair
                     </button>
                     <button onClick={handleDownloadReportPdf} className="px-4 py-2 text-sm font-medium text-white bg-secondary hover:bg-primary rounded-md shadow-sm transition flex items-center">
                        <UploadIcon className="h-4 w-4 mr-2 rotate-180" /> 
                        Baixar PDF
                     </button>
                 </div>
                 <div ref={reportRef}>
                    <TechnicalReport 
                        data={currentReport} 
                        onUpdate={handleAutoSaveReport}
                        userSettings={userSettings}
                        images={currentImagePreviews}
                        isPrinting={isPrintingReport}
                        onAddImage={handleAddImageToReport}
                        onRemoveImage={handleRemoveImageFromReport}
                        onAutoDescribe={handleAutoDescribeImage}
                    />
                 </div>
             </div>
        ) : null;
      case 'warranty-form':
          return <WarrantyInputForm onSubmit={handleGenerateWarranty} isLoading={false} />;
      case 'warranty-view':
          return currentWarranty ? (
              <WarrantyResult 
                data={currentWarranty} 
                userSettings={userSettings} 
                onReset={handleResetWarranty} 
                onAutoSave={handleAutoSaveWarranty}
              />
          ) : null;
      case 'history':
        return <QuoteHistory 
                  quotes={savedQuotes} 
                  reports={savedReports}
                  warranties={savedWarranties}
                  onNewQuote={handleReset} 
                  onNewReport={handleResetReport}
                  onViewQuote={handleViewQuote} 
                  onViewReport={handleViewReport}
                  onViewWarranty={handleViewWarranty}
                  onDeleteQuote={handleDeleteQuote} 
                  onDeleteReport={handleDeleteReport}
                  onDeleteWarranty={handleDeleteWarranty}
                  onUpdateQuoteStatus={handleUpdateQuoteStatus}
                />;
      case 'settings':
        return <UserSettingsForm settings={userSettings} onSave={handleSaveSettings} />;
      case 'form':
      default:
        return <QuoteInputForm onSubmit={handleGenerateQuote} onScanImage={handleScanImage} isLoading={false} currency={currency} setCurrency={setCurrency} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-4 sm:p-6 lg:p-8 font-sans">
      <header className="w-full max-w-5xl mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center cursor-pointer" onClick={handleGoHome}>
            {/* NOVO LOGOTIPO NO HEADER */}
             <img 
                src={WORKLY_LOGO_URL} 
                alt="Workly" 
                className="h-10 w-auto mr-2"
                onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const span = document.createElement('span');
                    span.className = 'text-2xl font-bold text-primary';
                    span.innerText = 'Workly.pt';
                    e.currentTarget.parentElement?.appendChild(span);
                }}
            />
        </div>
        <nav className="flex items-center space-x-2 sm:space-x-4 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 justify-center sm:justify-end">
            {page !== 'home' && (
                <button onClick={handleGoHome} className="flex items-center text-gray-600 font-semibold hover:text-primary transition whitespace-nowrap" title="Início">
                    <span className="hidden sm:inline">Início</span>
                </button>
            )}
            
            {/* Botão de Documentos em Destaque no Topo */}
            {page !== 'history' && page !== 'home' && page !== 'clarification' && page !== 'review-extraction' && (
                <button 
                    onClick={() => setPage('history')} 
                    className="flex items-center bg-white border border-gray-300 text-gray-700 px-3 py-1.5 rounded-lg shadow-sm font-semibold hover:bg-orange-50 hover:text-primary hover:border-orange-200 transition whitespace-nowrap" 
                    title="Acessar Meus Documentos"
                >
                    <HistoryIcon className="h-5 w-5 mr-1.5 text-gray-500" />
                    <span>Meus Documentos</span>
                </button>
            )}

            {page !== 'form' && page !== 'loading' && page !== 'home' && page !== 'clarification' && page !== 'review-extraction' && page !== 'consultant' && (
                 <button onClick={handleReset} className="flex items-center text-gray-600 font-semibold hover:text-primary transition whitespace-nowrap" title="Novo Orçamento">
                    <PencilIcon className="h-5 w-5 mr-1" />
                    <span className="hidden sm:inline">Orçamento</span>
                </button>
            )}
             {page !== 'report-form' && page !== 'loading' && page !== 'home' && page !== 'clarification' && page !== 'review-extraction' && page !== 'consultant' && (
                 <button onClick={handleResetReport} className="flex items-center text-gray-600 font-semibold hover:text-primary transition whitespace-nowrap" title="Novo Laudo Técnico">
                    <ClipboardDocumentIcon className="h-5 w-5 mr-1" />
                    <span className="hidden sm:inline">Laudo</span>
                </button>
            )}
            {page !== 'warranty-form' && page !== 'loading' && page !== 'home' && page !== 'clarification' && page !== 'review-extraction' && page !== 'consultant' && (
                 <button onClick={handleResetWarranty} className="flex items-center text-gray-600 font-semibold hover:text-primary transition whitespace-nowrap" title="Novo Termo de Garantia">
                    <ShieldCheckIcon className="h-5 w-5 mr-1" />
                    <span className="hidden sm:inline">Garantia</span>
                </button>
            )}
            {page !== 'consultant' && page !== 'home' && page !== 'loading' && page !== 'clarification' && page !== 'review-extraction' && (
                <button onClick={() => setPage('consultant')} className="flex items-center text-gray-600 font-semibold hover:text-primary transition whitespace-nowrap" title="Consultor IA">
                    <ChatBubbleLeftRightIcon className="h-6 w-6 mr-1" />
                    <span className="hidden sm:inline">Consultor</span>
                </button>
            )}
            
            {page !== 'clarification' && page !== 'review-extraction' && (
                <button onClick={() => setPage('settings')} className="flex items-center text-gray-600 font-semibold hover:text-primary transition whitespace-nowrap" title="Configurações">
                    <CogIcon className="h-6 w-6 mr-1" />
                    <span className="hidden sm:inline">Perfil</span>
                </button>
            )}
        </nav>
      </header>
      
      <main className="w-full max-w-5xl bg-white rounded-2xl shadow-xl p-6 sm:p-8 min-h-[500px] relative">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md" role="alert">
            <p className="font-bold">Erro</p>
            <p>{error}</p>
          </div>
        )}
        {renderContent()}
        
      </main>

      <footer className="w-full max-w-4xl mt-8 text-center text-gray-500 text-sm space-y-1">
        <p>&copy; {new Date().getFullYear()} Workly.pt - Soluções Inteligentes para Profissionais.</p>
        <p className="text-xs opacity-70">Potencializado por Google Gemini AI - <span className="font-mono bg-gray-200 px-1 rounded ml-1">{APP_VERSION}</span></p>
      </footer>
    </div>
  );
};

export default App;