

'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toPng } from 'html-to-image';


import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Phone, Mail, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';


// Define types for our data
interface StyleProperties {
  filter?: string;
  opacity?: number;
  color?: string;
}

interface Settings {
  doctor_name?: string;
  professional_id?: string;
  specialty?: string;
  address?: string;
  phone?: string;
  email?: string;
  clinic_name?: string;
  logo_url?: string;
  signature_url?: string;
  page_layout?: string;
  frame_url?: string;
  frame_color_transform?: StyleProperties | null;
  watermark_url?: string;
  watermark_style?: StyleProperties;
  doctor_gender?: 'male' | 'female' | 'other';
}

interface Prescription {
  id: number;
  created_at: string;
  patient_details: {
    name: string;
    age: number;
    weight: number;
    sex: string;
  };
  prescription_items: {
    medication_details: {
      name: string;
      commercialName?: string;
      dosage: string;
      route: string;
      frequency: string;
      duration: string;
      indications?: string;
    };
  }[];
}

interface FullPrescriptionData {
  prescription: Prescription;
  settings: Settings;
}

const getDoctorTitle = (settings: Settings) => {
    if (!settings) return '';
    switch (settings.doctor_gender) {
        case 'male': return 'Dr. ';
        case 'female': return 'Dra. ';
        default: return '';
    }
};

// =================================================================
// LAYOUT 1 - The default layout based on the original design
// =================================================================
function Layout1({ data, printRef }: { data: FullPrescriptionData, printRef: React.RefObject<HTMLDivElement> }) {
  const { prescription, settings } = data;
  const doctorTitle = getDoctorTitle(settings);

  const printableAreaStyle: React.CSSProperties = {
    position: 'relative',
    backgroundColor: 'white',
    width: '100%',
    aspectRatio: '1 / 1.414',
    overflow: 'hidden',
  };

  const frameStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: settings.frame_url ? `url(${settings.frame_url})` : 'none',
    backgroundSize: '100% 100%',
    backgroundRepeat: 'no-repeat',
    filter: settings.frame_color_transform?.filter || 'none',
    opacity: settings.frame_color_transform?.opacity || 1,
    zIndex: 1,
  };

  const watermarkContainerStyle: React.CSSProperties = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: 2,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    width: '60%', 
    height: '60%',
  };

  const watermarkStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    filter: settings.watermark_style?.filter || 'none',
    opacity: settings.watermark_style?.opacity ?? 0.2, 
  };
  
  const contentStyle: React.CSSProperties = {
    position: 'relative',
    zIndex: 3,
    padding: '3rem', // equivalent to p-12
    fontFamily: 'sans-serif',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    color: 'black',
  };
  
  return (
    <div ref={printRef} style={printableAreaStyle}>
      <div style={frameStyle}></div>
      
      {settings.watermark_url && (
          <div style={watermarkContainerStyle}>
              <Image
                  src={settings.watermark_url}
                  alt="Watermark"
                  width={500}
                  height={500}
                  style={watermarkStyle}
                  unoptimized
              />
          </div>
      )}
      
      <div style={contentStyle}>
          <header className="flex justify-between items-start">
              <div className="text-left w-1/2">
                  {settings.logo_url && (
                  <Image src={settings.logo_url} alt="Logo" width={80} height={80} className="mb-2" unoptimized/>
                  )}
                  <h2 className="font-bold text-lg">{settings.clinic_name || ''}</h2>
              </div>
              <div className="text-right w-1/2">
                  <h1 className="font-bold text-xl">{doctorTitle}{settings.doctor_name || 'Nombre Apellido'}</h1>
                  <p className="text-sm">{settings.specialty || 'Especialidad'}</p>
                  <p className="text-sm">Céd. Prof. {settings.professional_id || '0000000'}</p>
                  <p className="text-sm">{settings.address || 'Dirección del consultorio'}</p>
                  <div className="flex justify-end items-center gap-2 text-sm">
                      {settings.phone && <><Phone className="w-3 h-3"/><span>{settings.phone}</span></>}
                      {settings.phone && settings.email && <span>|</span>}
                      {settings.email && <><Mail className="w-3 h-3"/><span>{settings.email}</span></>}
                  </div>
              </div>
          </header>

          <Separator className="my-6 border-gray-300" />
          
          <div className="grid grid-cols-3 gap-4 text-sm mb-6">
              <div><strong>Paciente:</strong> {prescription.patient_details.name}</div>
              <div><strong>Edad:</strong> {prescription.patient_details.age} años</div>
              <div><strong>Peso:</strong> {prescription.patient_details.weight} kg</div>
              <div><strong>Folio:</strong> RX-{String(prescription.id).padStart(6, '0')}</div>
              <div className="capitalize"><strong>Sexo:</strong> {prescription.patient_details.sex}</div>
              <div>
                  <strong>Fecha:</strong> {format(new Date(prescription.created_at), "d 'de' MMMM 'de' yyyy", { locale: es })}
              </div>
          </div>

          <Separator className="my-6 border-gray-300" />

          <div className="space-y-4 flex-grow">
              <h3 className="font-bold text-lg mb-2">Rx.</h3>
              {prescription.prescription_items.map((item, index) => (
              <div key={index} className="pl-4 pb-3 border-b border-dashed">
                  <p className="font-semibold text-md">
                  {index + 1}. {item.medication_details.name}
                  {item.medication_details.commercialName && ` (${item.medication_details.commercialName})`}
                  {' - '}
                  {item.medication_details.dosage}
                  </p>
                  <div className="grid grid-cols-3 gap-x-4 text-sm mt-1 pl-4">
                      <span>Vía: {item.medication_details.route}</span>
                      <span>Frecuencia: {item.medication_details.frequency}</span>
                      <span>Duración: {item.medication_details.duration}</span>
                  </div>
                  {item.medication_details.indications && (
                  <p className="text-sm mt-1 pl-4">
                      Indicaciones: {item.medication_details.indications}
                  </p>
                  )}
              </div>
              ))}
          </div>

          <footer className="mt-auto pt-12 text-center">
              {settings.signature_url ? (
              <Image
                  src={settings.signature_url}
                  alt="Firma del Médico"
                  width={200}
                  height={100}
                  className="mx-auto"
                  unoptimized
              />
              ) : (
                  <div className="h-24"></div>
              )}
              <div className="border-t-2 border-gray-400 w-1/2 mx-auto mt-2 pt-1">
                  <p className="text-sm font-semibold">{doctorTitle}{settings.doctor_name || 'Firma del Médico'}</p>
              </div>
          </footer>
      </div>
    </div>
  );
}

// =================================================================
// LAYOUT 5 - Copied from Layout 1 as a starting point
// =================================================================
function Layout5({ data, printRef }: { data: FullPrescriptionData, printRef: React.RefObject<HTMLDivElement> }) {
  const { prescription, settings } = data;
  const doctorTitle = getDoctorTitle(settings);
  
  const accentColor = settings.frame_color_transform?.color || '#F472B6'; // Default to pink if no color is set
  const dynamicTextColor = { color: accentColor };

  const printableAreaStyle: React.CSSProperties = {
    position: 'relative',
    backgroundColor: 'white',
    width: '100%',
    aspectRatio: '1 / 1.414',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  };

  const frameStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: settings.frame_url ? `url(${settings.frame_url})` : 'none',
    backgroundSize: '100% 100%',
    backgroundRepeat: 'no-repeat',
    filter: settings.frame_color_transform?.filter || 'none',
    opacity: settings.frame_color_transform?.opacity || 1,
    zIndex: 1,
  };

  const watermarkContainerStyle: React.CSSProperties = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: 2,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    width: '60%', 
    height: '60%',
  };

  const watermarkStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    filter: settings.watermark_style?.filter || 'none',
    opacity: settings.watermark_style?.opacity ?? 0.2, 
  };
  
  const contentStyle: React.CSSProperties = {
    position: 'relative',
    zIndex: 3,
    padding: '3rem', // equivalent to p-12
    fontFamily: 'sans-serif',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  };
  
  return (
    <div ref={printRef} style={printableAreaStyle}>
      <div style={frameStyle}></div>
      
      {settings.watermark_url && (
          <div style={watermarkContainerStyle}>
              <Image
                  src={settings.watermark_url}
                  alt="Watermark"
                  width={500}
                  height={500}
                  style={watermarkStyle}
                  unoptimized
              />
          </div>
      )}
      
      <div style={contentStyle}>
          <header className="mb-4">
            <div className="flex justify-between items-center mb-4">
                <div>
                  <Image src={settings.logo_url || 'https://placehold.co/250x100.png'} alt="Logo" width={250} height={100} className="h-auto" unoptimized/>
                </div>
                <div className="text-right text-sm">
                  <h1 className="font-bold text-xl" style={dynamicTextColor}>{doctorTitle}{settings.doctor_name || 'Nombre Apellido'}</h1>
                  <p className="text-black">{settings.specialty || 'Especialidad'}</p>
                  <p className="text-black">Céd. Prof. {settings.professional_id || '0000000'}</p>
                </div>
            </div>
            <div className="text-center text-sm">
              <h2 className="font-bold text-lg" style={dynamicTextColor}>{settings.clinic_name || 'Nombre de la Clínica'}</h2>
              <p className="text-black">{settings.address || 'Dirección del consultorio'}</p>
            </div>
          </header>

          <Separator className="my-6 border-gray-300" />
          
          <div className="grid grid-cols-3 gap-4 text-sm mb-6">
              <div><strong style={dynamicTextColor}>Paciente:</strong> <span className="text-black">{prescription.patient_details.name}</span></div>
              <div><strong style={dynamicTextColor}>Edad:</strong> <span className="text-black">{prescription.patient_details.age} años</span></div>
              <div><strong style={dynamicTextColor}>Peso:</strong> <span className="text-black">{prescription.patient_details.weight} kg</span></div>
              <div><strong style={dynamicTextColor}>Folio:</strong> <span className="text-black">RX-{String(prescription.id).padStart(6, '0')}</span></div>
              <div className="capitalize"><strong style={dynamicTextColor}>Sexo:</strong> <span className="text-black">{prescription.patient_details.sex}</span></div>
              <div>
                  <strong style={dynamicTextColor}>Fecha:</strong> <span className="text-black">{format(new Date(prescription.created_at), "d 'de' MMMM 'de' yyyy", { locale: es })}</span>
              </div>
          </div>

          <Separator className="my-6 border-gray-300" />

          <div className="space-y-4 flex-grow pb-8">
              <h3 className="font-bold text-lg mb-2" style={dynamicTextColor}>Rx.</h3>
              {prescription.prescription_items.map((item, index) => (
              <div key={index} className="pl-4 pb-3 border-b border-dashed">
                  <p className="font-semibold text-md text-black">
                  <span style={dynamicTextColor}>{index + 1}. {item.medication_details.name}</span>
                  {item.medication_details.commercialName && ` (${item.medication_details.commercialName})`}
                  {' - '}
                  <span style={dynamicTextColor}>{item.medication_details.dosage}</span>
                  </p>
                  <div className="grid grid-cols-3 gap-x-4 text-sm mt-1 pl-4 text-black">
                      <span>Vía: {item.medication_details.route}</span>
                      <span>Frecuencia: {item.medication_details.frequency}</span>
                      <span>Duración: {item.medication_details.duration}</span>
                  </div>
                  {item.medication_details.indications && (
                  <p className="text-sm mt-1 pl-4">
                      <strong style={dynamicTextColor}>Indicaciones:</strong> <span className="text-black">{item.medication_details.indications}</span>
                  </p>
                  )}
              </div>
              ))}
          </div>
       
        <div className="pb-8">
            <div className="mt-auto">
                <footer>
                    {settings.signature_url ? (
                    <Image
                        src={settings.signature_url}
                        alt="Firma del Médico"
                        width={200}
                        height={100}
                        className="mx-auto"
                        unoptimized
                    />
                    ) : (
                        <div className="h-24"></div>
                    )}
                    <div className="border-t-2 border-gray-400 w-1/2 mx-auto mt-2 pt-1 text-center">
                        <p className="text-sm font-semibold" style={dynamicTextColor}>{doctorTitle}{settings.doctor_name || 'Firma del Médico'}</p>
                    </div>
                     <div className="flex justify-center items-center gap-4 text-black text-sm mt-4">
                      {settings.phone && <div className="flex items-center gap-1"><Phone className="w-3 h-3" style={dynamicTextColor}/><span>{settings.phone}</span></div>}
                      {settings.phone && settings.email && <span>|</span>}
                      {settings.email && <div className="flex items-center gap-1"><Mail className="w-3 h-3" style={dynamicTextColor}/><span>{settings.email}</span></div>}
                  </div>
                </footer>
            </div>
        </div>
      </div>
    </div>
  );
}


const LAYOUTS: { [key: string]: React.FC<{ data: FullPrescriptionData, printRef: React.RefObject<HTMLDivElement> }> } = {
  '1': Layout1,
  '5': Layout5,
  // ...otros layouts se pueden registrar aqui
};


// =================================================================
// LAYOUT SELECTOR - This component will choose which layout to render
// =================================================================
function LayoutSelector({ data, printRef }: { data: FullPrescriptionData, printRef: React.RefObject<HTMLDivElement> }) {
    const layoutId = data.settings.page_layout || '1';
    const SelectedLayout = LAYOUTS[layoutId] || LAYOUTS['1'];
    return <SelectedLayout data={data} printRef={printRef} />;
}


export default function PrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = React.useState<FullPrescriptionData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const printRef = React.useRef<HTMLDivElement>(null);


  React.useEffect(() => {
    if (!id) return;

    const fetchPrescriptionData = async () => {
      try {
        setLoading(true);

        const { data: prescriptionData, error: prescriptionError } = await supabase
          .from('prescriptions')
          .select(
            `
            id,
            created_at,
            patient_details,
            prescription_items (
              medication_details
            )
          `
          )
          .eq('id', id)
          .single();

        if (prescriptionError) throw new Error(`Error al buscar la receta: ${prescriptionError.message}`);
        
        const { data: settingsData, error: settingsError } = await supabase
          .from('settings')
          .select('*')
          .eq('id', 1)
          .single();
        
        if (settingsError && settingsError.code !== 'PGRST116') { // Allow not found error
             throw new Error(`Error al buscar la configuración: ${settingsError.message}`);
        }

        setData({
          prescription: prescriptionData as Prescription,
          settings: (settingsData || {}) as Settings,
        });

      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPrescriptionData();
  }, [id]);

  const generatePdf = async () => {
      if (!data) return;
      setLoading(true);

      const { prescription, settings } = data;
      const doc = new jsPDF('p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 15;
      const doctorTitle = getDoctorTitle(settings);

      try {
        // 1. Add Frame - PDF generation does not support CSS filters directly.
        // We capture the transformed image from the DOM instead.
        if (settings.frame_url) {
            const frameElement = document.getElementById('pdf-frame-container');
            if (frameElement) {
                const dataUrl = await toPng(frameElement, { cacheBust: true, pixelRatio: 2 });
                doc.addImage(dataUrl, 'PNG', 0, 0, pageWidth, pageHeight);
            }
        }
        
        // 2. Add Header
        if (settings.logo_url) {
             const response = await fetch(settings.logo_url);
             const blob = await response.blob();
             const reader = new FileReader();
             const dataUrl = await new Promise(resolve => {
                 reader.onload = () => resolve(reader.result);
                 reader.readAsDataURL(blob);
             });
            doc.addImage(dataUrl as string, 'PNG', margin, margin, 20, 20);
        }
        doc.setFontSize(14).setFont('helvetica', 'bold');
        doc.text(doctorTitle + (settings.doctor_name || 'Dr. Nombre Apellido'), pageWidth - margin, margin + 5, { align: 'right' });
        doc.setFontSize(9).setFont('helvetica', 'normal');
        doc.text(settings.specialty || 'Especialidad', pageWidth - margin, margin + 10, { align: 'right' });
        doc.text(`Céd. Prof. ${settings.professional_id || '0000000'}`, pageWidth - margin, margin + 14, { align: 'right' });
        doc.text(settings.address || 'Dirección del consultorio', pageWidth - margin, margin + 18, { align: 'right' });
        
        const phoneEmailText = [];
        if (settings.phone) phoneEmailText.push(`Tel: ${settings.phone}`);
        if (settings.email) phoneEmailText.push(`Email: ${settings.email}`);
        doc.text(phoneEmailText.join(' | '), pageWidth - margin, margin + 22, { align: 'right' });

        // 3. Patient Info
        let yPos = margin + 40;
        doc.setDrawColor(200);
        doc.line(margin, yPos - 5, pageWidth - margin, yPos - 5);
        
        doc.setFontSize(10);
        doc.text(`Paciente: ${prescription.patient_details.name}`, margin, yPos);
        doc.text(`Fecha: ${format(new Date(prescription.created_at), "d 'de' MMMM 'de' yyyy", { locale: es })}`, pageWidth - margin, yPos, { align: 'right'});
        yPos += 6;
        doc.text(`Edad: ${prescription.patient_details.age} años`, margin, yPos);
        doc.text(`Peso: ${prescription.patient_details.weight} kg`, margin + 60, yPos);
        doc.text(`Sexo: ${prescription.patient_details.sex}`, margin + 90, yPos);
        yPos += 6;
        doc.text(`Folio: RX-${String(prescription.id).padStart(6, '0')}`, margin, yPos);

        yPos += 10;
        doc.line(margin, yPos - 5, pageWidth - margin, yPos - 5);
        
        // 4. Medications Table
        doc.setFontSize(12).setFont('helvetica', 'bold');
        doc.text('Rx.', margin, yPos);
        yPos += 5;
        
        const tableBody = prescription.prescription_items.map((item, index) => {
            const med = item.medication_details;
            const name = `${index + 1}. ${med.name}${med.commercialName ? ` (${med.commercialName})` : ''} - ${med.dosage}`;
            const details = `Vía: ${med.route} | Frecuencia: ${med.frequency} | Duración: ${med.duration}`;
            const indications = med.indications ? `Indicaciones: ${med.indications}` : '';
            return [name, `${details}\n${indications}`];
        });

        autoTable(doc, {
            startY: yPos,
            body: tableBody,
            theme: 'plain',
            styles: {
                font: 'helvetica',
                fontSize: 10,
                cellPadding: 2,
            },
            columnStyles: {
                0: { fontStyle: 'bold' },
            },
            didParseCell: (data) => {
                if (data.column.index === 0) {
                     data.cell.styles.fontStyle = 'bold';
                }
                 if (data.column.index === 1 && data.cell.text.length > 1) {
                    const lines = data.cell.text[0].split('\n');
                    if (lines[1]) { // If indications exist
                         // This is tricky, autotable doesn't support easy multi-styling in one cell
                         // We are keeping it simple for now.
                    }
                }
            }
        });

        // 5. Signature
        const finalY = (doc as any).lastAutoTable.finalY || pageHeight - 40;
        if (settings.signature_url) {
             const response = await fetch(settings.signature_url);
             const blob = await response.blob();
             const reader = new FileReader();
             const dataUrl = await new Promise(resolve => {
                 reader.onload = () => resolve(reader.result);
                 reader.readAsDataURL(blob);
             });
            doc.addImage(dataUrl as string, 'PNG', (pageWidth/2) - 25, finalY + 15, 50, 25);
        }
        doc.line((pageWidth/2) - 40, finalY + 45, (pageWidth/2) + 40, finalY + 45);
        doc.setFontSize(10).text(doctorTitle + (settings.doctor_name || 'Firma del Médico'), pageWidth / 2, finalY + 50, { align: 'center'});

        // 6. Save
        doc.save(`receta-${prescription.patient_details.name.replace(/\s/g, '_')}-${prescription.id}.pdf`);

      } catch (err: any) {
         console.error('oops, something went wrong!', err);
         setError('No se pudo generar el PDF. ' + err);
      } finally {
        setLoading(false);
      }
  };


  if (loading && !data) {
    return <div className="flex h-screen items-center justify-center">Cargando receta...</div>;
  }

  if (error) {
    return <div className="flex h-screen items-center justify-center text-red-500">Error: {error}</div>;
  }

  if (!data) {
    return <div className="flex h-screen items-center justify-center">No se encontró la receta.</div>;
  }
  
  const { settings } = data;
  
   // A hidden container to generate the PDF from, ensuring styles are applied
  const pdfFrameGeneratorStyle: React.CSSProperties = {
      position: 'absolute',
      width: '827px', // A4 width in pixels at 96 DPI
      height: '1169px', // A4 height in pixels at 96 DPI
      top: '-9999px',
      left: '-9999px',
      zIndex: -10,
      backgroundImage: settings.frame_url ? `url(${settings.frame_url})` : 'none',
      backgroundSize: '100% 100%',
      backgroundRepeat: 'no-repeat',
      filter: settings.frame_color_transform?.filter || 'none',
      opacity: settings.frame_color_transform?.opacity || 1,
  };

  return (
    <div className="bg-gray-100 min-h-screen p-4 sm:p-8">
       <div className="max-w-4xl mx-auto mb-4 flex justify-end items-center gap-4 print:hidden">
          <Button onClick={generatePdf} disabled={loading}>
            {loading ? 'Generando...' : <><Printer className="mr-2 h-4 w-4" />Descargar PDF</>}
          </Button>
        </div>
        <div id="pdf-container" className="max-w-4xl mx-auto shadow-lg">
            <LayoutSelector data={data} printRef={printRef} />
        </div>
        {/* This div is used only for generating the PDF with the colored frame */}
        <div id="pdf-frame-container" style={pdfFrameGeneratorStyle}></div>
    </div>
  );
}
