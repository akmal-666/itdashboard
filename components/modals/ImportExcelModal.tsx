'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, FileSpreadsheet, Loader2, CheckCircle2, AlertTriangle, ChevronRight, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface Props {
  dashboardId: number;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type ImportStep = 'upload' | 'preview' | 'importing' | 'done';

export function ImportExcelModal({ dashboardId, open, onClose, onSuccess }: Props) {
  const { toast } = useToast();
  const [step, setStep] = useState<ImportStep>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [error, setError] = useState('');

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError('');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  if (!open) return null;

  const handlePreview = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('dashboardId', String(dashboardId));
      formData.append('preview', 'true');

      const res = await fetch('/api/import', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success) {
        setPreviewData(data.data);
        setStep('preview');
      } else {
        setError(data.error || 'Preview failed');
      }
    } catch {
      setError('Failed to parse file. Make sure it is a valid Excel file.');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setStep('importing');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('dashboardId', String(dashboardId));

      const res = await fetch('/api/import', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success) {
        setImportResult(data.data);
        setStep('done');
        toast({
          title: 'Import complete',
          description: `${data.data.inserted} inserted, ${data.data.updated} updated, ${data.data.errors} errors`,
          variant: data.data.errors > 0 ? 'default' : 'success' as any,
        });
      } else {
        setError(data.error || 'Import failed');
        setStep('preview');
      }
    } catch {
      setError('Import failed. Please try again.');
      setStep('preview');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (step === 'done') onSuccess();
    else onClose();
    // Reset state
    setTimeout(() => {
      setStep('upload');
      setFile(null);
      setPreviewData(null);
      setImportResult(null);
      setError('');
    }, 300);
  };

  const reqData = previewData?.requirements;
  const hasErrors = reqData?.errorRows > 0;
  const criticalErrors = reqData?.rows?.filter((r: any) => r.errors?.length > 0 && !r.req_id) || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={step !== 'importing' ? handleClose : undefined} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl z-10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Import Excel</h2>
              <p className="text-xs text-slate-400">Upload requirements data from Excel file</p>
            </div>
          </div>
          <button onClick={handleClose} disabled={step === 'importing'} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 disabled:opacity-50">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-100 bg-slate-50">
          {[
            { key: 'upload', label: '1. Upload' },
            { key: 'preview', label: '2. Preview' },
            { key: 'importing', label: '3. Import' },
            { key: 'done', label: '4. Done' },
          ].map((s, i) => (
            <div key={s.key} className="flex items-center gap-2">
              {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300" />}
              <span className={cn(
                'text-xs font-medium px-2 py-0.5 rounded-full',
                s.key === step ? 'bg-blue-600 text-white' :
                ['upload', 'preview', 'importing', 'done'].indexOf(s.key) < ['upload', 'preview', 'importing', 'done'].indexOf(step)
                  ? 'text-green-600 bg-green-100' : 'text-slate-400'
              )}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {/* Upload step */}
          {step === 'upload' && (
            <div className="space-y-4">
              <div
                {...getRootProps()}
                className={cn(
                  'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all',
                  isDragActive ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50',
                  file && 'border-green-400 bg-green-50'
                )}
              >
                <input {...getInputProps()} />
                {file ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                      <FileSpreadsheet className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="font-medium text-green-700">{file.name}</p>
                    <p className="text-xs text-green-600">{(file.size / 1024).toFixed(1)} KB</p>
                    <p className="text-xs text-slate-500">Click or drag to replace</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-14 h-14 bg-slate-100 rounded-xl flex items-center justify-center">
                      <Upload className="w-7 h-7 text-slate-400" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-700">Drop your Excel file here</p>
                      <p className="text-sm text-slate-400 mt-1">or click to browse</p>
                    </div>
                    <p className="text-xs text-slate-400 bg-slate-100 px-3 py-1 rounded-full">.xlsx, .xls — max 10MB</p>
                  </div>
                )}
              </div>

              {/* Template info */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold text-blue-800">Expected Excel Structure</h4>
                  <a
                    href="/api/template"
                    download="dms_import_template.xlsx"
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    <Download className="w-3 h-3" />
                    Download Template
                  </a>
                </div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <p className="font-medium text-blue-700 mb-1">Sheet 1: Requirement</p>
                    <p className="text-blue-600 text-[11px]">Req ID, Title, Category, Platform, Requestor, PIC, Status, Progress, Start Date, Due Date, Planned MD, Actual MD</p>
                  </div>
                  <div>
                    <p className="font-medium text-blue-700 mb-1">Sheet 2: Resource Capacity</p>
                    <p className="text-blue-600 text-[11px]">Team, Month, Capacity MD</p>
                  </div>
                  <div>
                    <p className="font-medium text-blue-700 mb-1">Sheet 3: Delivery Target</p>
                    <p className="text-blue-600 text-[11px]">Month, Team, Target, Actual</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preview step */}
          {step === 'preview' && reqData && (
            <div className="space-y-4">
              {/* Summary stats */}
              <div className="grid grid-cols-5 gap-3">
                {[
                  { label: 'Total Rows', value: reqData.totalRows, color: 'slate' },
                  { label: 'Valid', value: reqData.validRows, color: 'green' },
                  { label: 'To Insert', value: reqData.insertRows, color: 'blue' },
                  { label: 'To Update', value: reqData.updateRows, color: 'indigo' },
                  { label: 'Errors', value: reqData.errorRows, color: 'red' },
                ].map(s => (
                  <div key={s.label} className={`bg-${s.color}-50 border border-${s.color}-100 rounded-lg p-3 text-center`}>
                    <div className={`text-xl font-bold text-${s.color}-700`}>{s.value}</div>
                    <div className={`text-xs text-${s.color}-600`}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Preview table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-slate-600 w-8">#</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-600">Req ID</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-600">Title</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-600">Platform</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-600">Status</th>
                      <th className="px-3 py-2 text-right font-semibold text-slate-600">Progress</th>
                      <th className="px-3 py-2 text-right font-semibold text-slate-600">Plan MD</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-600">Action</th>
                      <th className="px-3 py-2 text-left font-semibold text-slate-600">Issues</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reqData.rows.slice(0, 15).map((row: any, i: number) => (
                      <tr key={i} className={cn('border-t border-slate-100', row.errors?.length > 0 ? 'bg-red-50' : 'hover:bg-slate-50')}>
                        <td className="px-3 py-2 text-slate-400">{row.rowIndex}</td>
                        <td className="px-3 py-2 font-mono font-medium text-blue-600">{row.req_id || '-'}</td>
                        <td className="px-3 py-2 text-slate-700 max-w-[150px] truncate">{row.title || '-'}</td>
                        <td className="px-3 py-2 text-slate-600">{row.platform || '-'}</td>
                        <td className="px-3 py-2 text-slate-600">{row.status || '-'}</td>
                        <td className="px-3 py-2 text-right text-slate-600">{row.progress}%</td>
                        <td className="px-3 py-2 text-right text-slate-600">{row.planned_md}</td>
                        <td className="px-3 py-2">
                          {row.errors?.length > 0 ? (
                            <span className="text-red-500 font-medium">Error</span>
                          ) : row.isUpdate ? (
                            <span className="text-blue-600 font-medium">Update</span>
                          ) : (
                            <span className="text-green-600 font-medium">Insert</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-red-500 text-[10px] max-w-[150px]">
                          {row.errors?.slice(0, 2).join('; ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {reqData.rows.length > 15 && (
                  <div className="px-3 py-2 text-xs text-slate-400 text-center border-t border-slate-100 bg-slate-50">
                    ... and {reqData.rows.length - 15} more rows
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Importing step */}
          {step === 'importing' && (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <div className="text-center">
                <p className="font-medium text-slate-800">Importing data...</p>
                <p className="text-sm text-slate-500 mt-1">Please wait while we process your file</p>
              </div>
            </div>
          )}

          {/* Done step */}
          {step === 'done' && importResult && (
            <div className="flex flex-col items-center justify-center py-8 gap-4">
              <div className={cn(
                'w-16 h-16 rounded-full flex items-center justify-center',
                importResult.status === 'success' ? 'bg-green-100' :
                importResult.status === 'partial' ? 'bg-amber-100' : 'bg-red-100'
              )}>
                {importResult.status === 'success' ? (
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                ) : (
                  <AlertTriangle className="w-8 h-8 text-amber-600" />
                )}
              </div>
              <div className="text-center">
                <p className="font-bold text-slate-900 text-lg">Import {importResult.status === 'success' ? 'Successful' : 'Partial'}</p>
                <p className="text-sm text-slate-500 mt-1">
                  {importResult.inserted} inserted, {importResult.updated} updated
                  {importResult.errors > 0 && `, ${importResult.errors} failed`}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-4 w-full max-w-sm">
                {[
                  { label: 'Total', value: importResult.totalRows, color: 'slate' },
                  { label: 'Inserted', value: importResult.inserted, color: 'green' },
                  { label: 'Updated', value: importResult.updated, color: 'blue' },
                  { label: 'Errors', value: importResult.errors, color: importResult.errors > 0 ? 'red' : 'slate' },
                ].map(s => (
                  <div key={s.label} className="text-center">
                    <div className={`text-2xl font-bold text-${s.color}-600`}>{s.value}</div>
                    <div className="text-xs text-slate-500">{s.label}</div>
                  </div>
                ))}
              </div>
              {importResult.errorMessages?.length > 0 && (
                <div className="w-full bg-red-50 border border-red-100 rounded-xl p-3 text-xs text-red-600 space-y-1 max-h-32 overflow-y-auto">
                  {importResult.errorMessages.map((e: string, i: number) => (
                    <div key={i} className="flex gap-1.5"><span>•</span>{e}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          {step === 'upload' && (
            <>
              <button onClick={handleClose} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors">
                Cancel
              </button>
              <button
                onClick={handlePreview}
                disabled={!file || loading}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium disabled:opacity-50 flex items-center gap-2 transition-colors"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Parsing...</> : 'Preview Import →'}
              </button>
            </>
          )}
          {step === 'preview' && (
            <>
              <button onClick={() => setStep('upload')} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors">
                ← Back
              </button>
              <button onClick={handleClose} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors">
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={reqData?.validRows === 0}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium flex items-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Import {reqData?.validRows > 0 ? `${reqData.validRows} rows` : ''}
              </button>
            </>
          )}
          {step === 'done' && (
            <button
              onClick={handleClose}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors"
            >
              Done ✓
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
