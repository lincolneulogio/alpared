'use client';

import { Award, FileText, Download, CheckCircle } from 'lucide-react';

export interface Certificate {
  id: string;
  name: string;
  type: string;
  url: string;
}

interface CertificatesDownloadProps {
  certificates?: Certificate[];
}

export function CertificatesDownload({ certificates = [] }: CertificatesDownloadProps) {
  if (!certificates.length) {
    return null;
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'senasa':
        return <CheckCircle className="w-5 h-5" />;
      case 'genealogy':
        return <Award className="w-5 h-5" />;
      case 'warranty':
        return <Award className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  const handleDownload = (url: string, name: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <Award className="w-5 h-5 text-teal-600" />
        Certificados y Documentos
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {certificates.map((cert) => (
          <div
            key={cert.id}
            className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-teal-500 hover:bg-teal-50 dark:hover:bg-teal-950/20 transition-colors"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="text-teal-600 dark:text-teal-400 flex-shrink-0">
                {getIcon(cert.type)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {cert.name}
                </p>
              </div>
            </div>
            
            <button
              onClick={() => handleDownload(cert.url, cert.name)}
              className="ml-2 flex-shrink-0 p-2 text-teal-600 hover:text-teal-700 hover:bg-teal-100 dark:hover:bg-teal-900 rounded transition-colors"
              title={`Descargar ${cert.name}`}
              aria-label={`Descargar ${cert.name}`}
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
