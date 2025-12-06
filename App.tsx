import React, { useState } from 'react';
import { Loader2, Download, AlertCircle, RefreshCcw, CheckCircle2, ArrowRight, FileSignature, Sparkles, Layers, FileArchive } from 'lucide-react';
import Header from './components/Header';
import FileUpload from './components/FileUpload';
import PreviewTable from './components/PreviewTable';
import HistoryPanel from './components/HistoryPanel';
import { extractDataFromFiles } from './services/geminiService';
import { downloadExcel, OutputMode } from './services/excelService';
import { saveHistoryItem } from './services/historyService';
import { translations, Language } from './services/translations';
import { ExtractionResult, ProcessingStatus } from './types';

const App: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [result, setResult] = useState<ExtractionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  
  // File name state and validation
  const [fileName, setFileName] = useState<string>("converted_data");
  const [fileNameError, setFileNameError] = useState<string | null>(null);

  // History State
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);

  // Output options: 'zip' | 'workbook' | 'combined'
  const [outputMode, setOutputMode] = useState<OutputMode>('workbook');

  // Language State
  const [lang, setLang] = useState<Language>('en');
  const t = translations[lang];

  const handleFilesSelected = (selectedFiles: File[]) => {
    setFiles(selectedFiles);
    // Reset state when new files are added if we were previously done or in error
    if (status === ProcessingStatus.COMPLETE || status === ProcessingStatus.ERROR) {
      setStatus(ProcessingStatus.IDLE);
      setResult(null);
      setError(null);
      setError(null);
      setProgress({ current: 0, total: 0 });
    }
    
    // Default mode logic: 
    // If >1 file, default to workbook (separate sheets). 
    // If 1 file, workbook/combined doesn't differ much, but 'workbook' is safer default.
    setOutputMode('workbook');
  };

  const processFiles = async () => {
    if (files.length === 0) return;

    setStatus(ProcessingStatus.PROCESSING);
    setError(null);
    setProgress({ current: 0, total: files.length });

    try {
      const extractionResult = await extractDataFromFiles(files, (current, total) => {
        setProgress({ current, total });
      });
      setResult(extractionResult);
      setStatus(ProcessingStatus.COMPLETE);
      
      // Auto-save to history
      saveHistoryItem(files, extractionResult);
      // Trigger refresh in history panel
      setHistoryRefreshTrigger(prev => prev + 1);

    } catch (err: any) {
      console.error(err);
      setStatus(ProcessingStatus.ERROR);
      setError(err.message || "An unexpected error occurred during processing. Please try again.");
    }
  };

  const validateFileName = (name: string): string | null => {
    if (!name || name.trim().length === 0) {
      return "Filename cannot be empty";
    }
    if (!/^[a-zA-Z0-9\-_ ]+$/.test(name)) {
      return "Only letters, numbers, spaces, hyphens & underscores allowed";
    }
    return null;
  };

  const handleFileNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setFileName(newName);
    setFileNameError(validateFileName(newName));
  };

  const handleDownload = () => {
    const validationError = validateFileName(fileName);
    if (validationError) {
      setFileNameError(validationError);
      return;
    }

    if (result) {
      // Determine extension based on mode
      let extension = '.xlsx';
      if (outputMode === 'zip' && files.length > 1) {
        extension = '.zip';
      }
      
      const finalName = fileName.endsWith(extension) ? fileName : `${fileName}${extension}`;
      downloadExcel(result, finalName, outputMode);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setResult(null);
    setStatus(ProcessingStatus.IDLE);
    setError(null);
    setFileName("converted_data");
    setFileNameError(null);
    setProgress({ current: 0, total: 0 });
    setOutputMode('workbook');
  };

  // Calculate percentage for progress bar
  const progressPercentage = progress.total > 0 
    ? Math.round((progress.current / progress.total) * 100) 
    : 0;

  return (
    <div className="min-h-screen font-sans text-slate-900 bg-slate-50 relative overflow-hidden">
      {/* Aesthetic Background Elements - Professional Blue Gradient */}
      <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none"></div>
      <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-blue-100/40 rounded-full blur-3xl opacity-60 animate-float pointer-events-none mix-blend-multiply"></div>
      <div className="absolute bottom-[0%] left-[-10%] w-[500px] h-[500px] bg-slate-200/40 rounded-full blur-3xl opacity-50 pointer-events-none mix-blend-multiply"></div>
      <div className="absolute top-[30%] left-[20%] w-[300px] h-[300px] bg-sky-100/30 rounded-full blur-3xl opacity-50 animate-float delay-1000 pointer-events-none mix-blend-multiply"></div>
      
      <div className="relative z-10 flex flex-col min-h-screen">
        <Header 
          onOpenHistory={() => setIsHistoryOpen(true)} 
          lang={lang} 
          setLang={setLang} 
        />
        
        <HistoryPanel 
          isOpen={isHistoryOpen} 
          onClose={() => setIsHistoryOpen(false)} 
          refreshTrigger={historyRefreshTrigger}
          lang={lang}
        />

        <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-24">
          
          {/* Intro Section */}
          {status === ProcessingStatus.IDLE && files.length === 0 && (
            <div className="text-center max-w-3xl mx-auto mb-16 animate-fade-in-up">
              <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white border border-blue-100 rounded-full text-blue-600 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
                <Sparkles className="w-3 h-3 text-blue-500" />
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-sky-600">{t.heroSubtitle}</span>
              </div>
              <h2 className="text-5xl font-extrabold text-slate-900 tracking-tight leading-tight mb-8">
                {t.heroTitle.split('Data')[0]} <br />
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500">
                    {t.heroTitle.includes('Données') ? 'données structurées' : 'Structured Data'}
                </span>
              </h2>
            </div>
          )}

          {/* Upload Section */}
          {status === ProcessingStatus.IDLE && (
            <div className="max-w-3xl mx-auto bg-white/60 backdrop-blur-xl rounded-3xl shadow-2xl shadow-blue-900/5 border border-white/60 animate-scale-in">
              <div className="p-1">
                  <div className="bg-white/80 rounded-[20px] p-8 border border-slate-50">
                    <FileUpload onFilesSelected={handleFilesSelected} lang={lang} />
                    
                    {files.length > 0 && (
                      <div className="mt-8 flex justify-center animate-fade-in">
                        <button
                          onClick={processFiles}
                          className="group flex items-center px-8 py-4 bg-gradient-to-r from-blue-700 to-blue-600 text-white rounded-xl font-bold shadow-xl shadow-blue-500/20 hover:shadow-blue-500/30 hover:to-blue-500 transition-all duration-300 transform hover:scale-[1.02] active:scale-95 focus:outline-none focus:ring-4 focus:ring-blue-200"
                        >
                          {lang === 'en' ? "Convert to Excel" : "Convertir en Excel"}
                          <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    )}
                  </div>
              </div>
            </div>
          )}

          {/* Processing State with Progress Bar */}
          {status === ProcessingStatus.PROCESSING && (
            <div className="max-w-xl mx-auto text-center py-16 animate-fade-in">
              <div className="relative inline-flex items-center justify-center mb-12">
                <div className="absolute inset-0 bg-blue-100/50 rounded-full animate-ping opacity-75"></div>
                <div className="relative bg-white p-8 rounded-full shadow-2xl shadow-blue-200/50 border border-blue-50">
                  <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                </div>
              </div>
              <h3 className="text-3xl font-bold text-slate-900 mb-3 tracking-tight">{t.processing}</h3>
              <p className="text-slate-500 mb-8 text-lg font-light">{t.processingSub}</p>
              
              {/* Progress Bar Component */}
              <div className="mt-8 max-w-md mx-auto px-4">
                <div className="flex justify-between mb-3 text-sm">
                  <span className="font-bold text-slate-700 bg-white/80 px-2 py-0.5 rounded text-xs tracking-wide shadow-sm">
                    {progress.current} / {progress.total}
                  </span>
                  <span className="font-bold text-blue-600">
                    {progressPercentage}%
                  </span>
                </div>
                <div className="w-full bg-slate-200/50 rounded-full h-2.5 overflow-hidden shadow-inner border border-slate-200/50">
                  <div 
                    className="bg-gradient-to-r from-blue-600 to-sky-500 h-2.5 rounded-full transition-all duration-500 ease-out shadow-[0_0_10px_rgba(59,130,246,0.4)]" 
                    style={{ width: `${progressPercentage}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {status === ProcessingStatus.ERROR && (
            <div className="max-w-2xl mx-auto mt-8 p-6 bg-red-50/80 backdrop-blur border border-red-100 rounded-2xl flex items-start space-x-4 shadow-lg shadow-red-500/5 animate-fade-in">
              <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-lg font-bold text-red-900">{t.processingFailed}</h3>
                <p className="text-red-700 mt-1 mb-4 leading-relaxed opacity-90">{error}</p>
                <button 
                  onClick={handleReset}
                  className="flex items-center text-sm font-bold text-red-600 bg-white px-4 py-2 rounded-lg border border-red-100 hover:bg-red-50 transition-colors shadow-sm"
                >
                  <RefreshCcw className="w-4 h-4 mr-2" />
                  {t.tryAgain}
                </button>
              </div>
            </div>
          )}

          {/* Results Section */}
          {status === ProcessingStatus.COMPLETE && result && (
            <div className="max-w-6xl mx-auto space-y-8 animate-fade-in-up">
              {/* Success & Action Card */}
              <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-blue-900/5 border border-white/50 p-1 flex flex-col lg:flex-row items-center justify-between gap-6 overflow-visible ring-1 ring-white/60">
                <div className="w-full h-full bg-white/80 rounded-[20px] p-6 flex flex-col lg:flex-row items-center justify-between gap-6">
                  
                  <div className="flex items-center space-x-5 w-full lg:w-auto">
                    <div className="bg-emerald-50 p-3 rounded-2xl shrink-0 animate-scale-in shadow-inner border border-emerald-100/50">
                      <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-800 tracking-tight">{t.extractionComplete}</h2>
                      <p className="text-slate-500 font-medium">{t.foundTables(result.tables.length, files.length)}</p>
                    </div>
                  </div>

                  {/* Actions Area */}
                  <div className="flex flex-col space-y-4 w-full lg:w-auto">
                    
                    {/* Output Mode Selection */}
                    {files.length > 1 && (
                      <div className="flex flex-col sm:flex-row items-center justify-end space-y-2 sm:space-y-0 sm:space-x-3 bg-slate-50/80 px-4 py-2 rounded-xl border border-slate-100">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap mr-2">
                           {t.outputModeLabel}
                        </span>
                        
                        <div className="flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
                            <button
                                onClick={() => setOutputMode('zip')}
                                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${outputMode === 'zip' ? 'bg-blue-100 text-blue-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}
                                title={t.outputModes.zip}
                            >
                                ZIP
                            </button>
                            <button
                                onClick={() => setOutputMode('workbook')}
                                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${outputMode === 'workbook' ? 'bg-blue-100 text-blue-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}
                                title={t.outputModes.workbook}
                            >
                                {lang === 'en' ? 'Tabs' : 'Onglets'}
                            </button>
                            <button
                                onClick={() => setOutputMode('combined')}
                                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${outputMode === 'combined' ? 'bg-blue-100 text-blue-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}
                                title={t.outputModes.combined}
                            >
                                {lang === 'en' ? 'Merged' : 'Combiné'}
                            </button>
                        </div>
                      </div>
                    )}

                    {/* Filename Input & Download Actions */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-3 w-full lg:w-auto p-2 rounded-2xl">
                      <div className="relative w-full sm:w-72 group">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FileSignature className={`h-4 w-4 transition-colors ${fileNameError ? 'text-red-400' : 'text-slate-400 group-focus-within:text-blue-500'}`} />
                        </div>
                        <input
                          type="text"
                          value={fileName}
                          onChange={handleFileNameChange}
                          placeholder={t.fileName}
                          className={`block w-full pl-10 pr-12 py-3 border-2 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-0 font-medium transition duration-200 ease-in-out
                            ${fileNameError 
                              ? 'border-red-100 text-red-900 focus:border-red-300' 
                              : 'border-slate-100 text-slate-700 focus:border-blue-500/50'
                            }`}
                        />
                        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                          <span className="text-slate-400 text-xs font-bold tracking-wider bg-slate-100 px-1.5 py-0.5 rounded">
                            {(outputMode === 'zip' && files.length > 1) ? 'ZIP' : 'XLSX'}
                          </span>
                        </div>
                        {/* Validation Error Message */}
                        {fileNameError && (
                          <div className="absolute top-full left-0 mt-2 w-full z-10 animate-fade-in">
                            <p className="text-[11px] font-bold text-red-500 bg-red-50 px-3 py-2 rounded-lg border border-red-100 shadow-lg flex items-center">
                              <AlertCircle className="w-3.5 h-3.5 mr-1.5" />
                              {fileNameError}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex w-full sm:w-auto space-x-2">
                        <button
                          onClick={handleDownload}
                          disabled={!!fileNameError}
                          className={`flex-1 sm:flex-none flex items-center justify-center px-6 py-3 rounded-xl font-bold shadow-lg transition-all transform focus:outline-none focus:ring-4 focus:ring-blue-100
                            ${fileNameError 
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' 
                              : 'bg-gradient-to-r from-blue-700 to-blue-600 text-white hover:to-blue-500 shadow-blue-500/20 hover:shadow-blue-500/30 hover:scale-[1.02] active:scale-95'
                            }`}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          {t.download}
                        </button>
                        <button
                          onClick={handleReset}
                          className="group flex-none px-4 py-3 text-slate-500 bg-white border-2 border-slate-100 hover:border-blue-200 hover:text-blue-700 rounded-xl font-bold transition-all transform hover:scale-[1.02] active:scale-95 focus:outline-none focus:ring-4 focus:ring-slate-100"
                          title={t.startOver}
                        >
                          <RefreshCcw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                {result.tables.map((table, index) => (
                  <div key={index} className="animate-fade-in-up" style={{ animationDelay: `${index * 150}ms` }}>
                    <PreviewTable data={table} lang={lang} />
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 py-10 bg-white/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-slate-400 text-sm font-medium">© {new Date().getFullYear()} DocTab.ai. {t.footer.secure}</p>
            <div className="flex space-x-8 mt-4 md:mt-0">
              <a href="#" className="text-slate-400 hover:text-blue-600 text-sm font-semibold transition-colors">{t.footer.privacy}</a>
              <a href="#" className="text-slate-400 hover:text-blue-600 text-sm font-semibold transition-colors">{t.footer.terms}</a>
              <a href="#" className="text-slate-400 hover:text-blue-600 text-sm font-semibold transition-colors">{t.footer.support}</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default App;