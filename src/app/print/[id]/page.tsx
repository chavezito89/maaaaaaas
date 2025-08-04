

'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import jsPDF from 'jspdf';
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

interface PrescriptionItem {
    medication_details: {
      name: string;
      commercialName?: string;
      dosage: string;
      route: string;
      frequency: string;
      duration: string;
      indications?: string;
    };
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
  prescription_items: PrescriptionItem[];
}

interface FullPrescriptionData {
  prescription: Prescription;
  settings: Settings;
}

const getDoctorTitle = (settings: Settings) => {
    switch (settings.doctor_gender) {
        case 'male': return 'Dr. ';
        case 'female': return 'Dra. ';
        default: return '';
    }
};

const PageComponent = React.forwardRef<HTMLDivElement, { 
    data: FullPrescriptionData, 
    items: PrescriptionItem[],
    pageNumber: number,
    totalPages: number,
}>(( { data, items, pageNumber, totalPages }, ref) => {
    const layoutId = data.settings.page_layout || '1';
    const SelectedLayout = LAYOUTS[layoutId] || LAYOUTS['1'];
    return <SelectedLayout data={data} items={items} pageNumber={pageNumber} totalPages={totalPages} ref={ref} />;
});
PageComponent.displayName = "PageComponent";


// =================================================================
// LAYOUT 1 - The default layout based on the original design
// =================================================================
const Layout1 = React.forwardRef<HTMLDivElement, { 
    data: FullPrescriptionData, 
    items: PrescriptionItem[],
    pageNumber: number,
    totalPages: number,
}>(({ data, items, pageNumber, totalPages }, ref) => {
  const { prescription, settings } = data;
  const doctorTitle = getDoctorTitle(settings);

  const printableAreaStyle: React.CSSProperties = {
    position: 'relative',
    backgroundColor: 'white',
    width: '100%',
    aspectRatio: '8.5 / 11',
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
    fontFamily: 'Manrope, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    color: 'black',
  };
  
  return (
    <div ref={ref} style={printableAreaStyle}>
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
                  <Image src={settings.logo_url} alt="Logo" width={68} height={68} className="mb-2" unoptimized/>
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

          <Separator className="my-4 border-gray-300" />
          
           <div className="text-sm space-y-1">
              <div className="grid grid-cols-1">
                  <div><strong>Paciente:</strong> {prescription.patient_details.name}</div>
              </div>
              <div className="grid grid-cols-5 gap-x-4">
                  <div><strong>Edad:</strong> {prescription.patient_details.age} años</div>
                  <div><strong>Peso:</strong> {prescription.patient_details.weight} kg</div>
                  <div className="capitalize"><strong>Sexo:</strong> {prescription.patient_details.sex}</div>
                  <div><strong>Folio:</strong> RX-{String(prescription.id).padStart(6, '0')}</div>
                  <div>
                      <strong>Fecha:</strong> {format(new Date(prescription.created_at), "d/MM/yy", { locale: es })}
                  </div>
              </div>
          </div>

          <Separator className="my-4 border-gray-300" />

          <div className="space-y-4 flex-grow">
              <h3 className="font-bold text-lg mb-2">Rx.</h3>
              {items.map((item, index) => (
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

          <footer className="mt-auto pt-8 text-center">
              {totalPages > 1 && <p className="text-xs mb-2">Página {pageNumber} de {totalPages}</p>}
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
});
Layout1.displayName = 'Layout1';

// =================================================================
// LAYOUT 5 - Copied from Layout 1 as a starting point
// =================================================================
const Layout5 = React.forwardRef<HTMLDivElement, { 
    data: FullPrescriptionData, 
    items: PrescriptionItem[],
    pageNumber: number,
    totalPages: number,
}>(({ data, items, pageNumber, totalPages }, ref) => {
  const { prescription, settings } = data;
  const doctorTitle = getDoctorTitle(settings);
  
  const accentColor = settings.frame_color_transform?.color || '#E54879'; // Pinkish default
  const dynamicTextColor = { color: accentColor };

  const printableAreaStyle: React.CSSProperties = {
    position: 'relative',
    backgroundColor: 'white',
    width: '100%',
    aspectRatio: '8.5 / 11',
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
    fontFamily: 'Manrope, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  };
  
  return (
    <div ref={ref} style={printableAreaStyle}>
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
                <div className="relative w-1/2 h-[102px]">
                  <Image src={settings.logo_url || 'https://placehold.co/400x250.png'} alt="Logo" fill style={{objectFit: "contain", objectPosition: "left"}} unoptimized/>
                </div>
                <div className="text-right text-sm">
                  <h2 className="font-bold text-2xl" style={dynamicTextColor}>{settings.clinic_name || 'Nombre de la Clínica'}</h2>
                  <p className="text-black">{settings.address || 'Dirección del consultorio'}</p>
                </div>
            </div>
            <div className="text-center text-sm mt-2.5">
                <h1 className="font-bold text-2xl" style={dynamicTextColor}>{doctorTitle}{settings.doctor_name || 'Nombre Apellido'}</h1>
                <p className="text-black">{settings.specialty || 'Especialidad'}</p>
                <p className="text-black">Céd. Prof. {settings.professional_id || '0000000'}</p>
            </div>
          </header>

          <Separator className="mt-4 mb-0 border-gray-300" />
          
          <div className="text-sm space-y-1">
              <div className="grid grid-cols-1">
                  <div><strong style={dynamicTextColor}>Paciente:</strong> <span className="text-black">{prescription.patient_details.name}</span></div>
              </div>
              <div className="grid grid-cols-5 gap-x-4">
                  <div><strong style={dynamicTextColor}>Edad:</strong> <span className="text-black">{prescription.patient_details.age} años</span></div>
                  <div><strong style={dynamicTextColor}>Peso:</strong> <span className="text-black">{prescription.patient_details.weight} kg</span></div>
                  <div className="capitalize"><strong style={dynamicTextColor}>Sexo:</strong> <span className="text-black">{prescription.patient_details.sex}</span></div>
                  <div><strong style={dynamicTextColor}>Folio:</strong> <span className="text-black">RX-{String(prescription.id).padStart(6, '0')}</span></div>
                  <div>
                      <strong style={dynamicTextColor}>Fecha:</strong> <span className="text-black">{format(new Date(prescription.created_at), "d/MM/yy", { locale: es })}</span>
                  </div>
              </div>
          </div>

          <Separator className="my-4 border-gray-300 pb-[16px]" />

          <div className="space-y-4 flex-grow">
              <h3 className="font-bold text-lg mb-2" style={dynamicTextColor}>Rx.</h3>
              {items.map((item, index) => (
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
       
        <div className="mt-auto">
             <div className="pb-8">
                <footer>
                    <div className="mt-auto">
                        <div className="pt-8">
                             {totalPages > 1 && <p className="text-xs mb-2 text-center text-gray-500">Página {pageNumber} de {totalPages}</p>}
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
                        </div>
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
});
Layout5.displayName = 'Layout5';


const LAYOUTS: { [key: string]: React.FC<any> } = {
  '1': Layout1,
  '5': Layout5,
  // ...otros layouts se pueden registrar aqui
};


// =================================================================
// MAIN COMPONENT
// =================================================================
export default function PrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = React.useState<FullPrescriptionData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  
  const [paginatedItems, setPaginatedItems] = React.useState<PrescriptionItem[][]>([]);
  const pageRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  // Invisible container for measurement
  const measurementRef = React.useRef<HTMLDivElement>(null);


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

        const fullData = {
          prescription: prescriptionData as Prescription,
          settings: (settingsData || {}) as Settings,
        };

        setData(fullData);
        // Initially, put all items on one page for measurement
        setPaginatedItems([fullData.prescription.prescription_items]);

      } catch (err: any) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchPrescriptionData();
  }, [id]);

  // Effect for paginating content after it has rendered for measurement
  React.useEffect(() => {
      if (!data || !measurementRef.current) return;

      const container = measurementRef.current;
      const header = container.querySelector('[data-id="header"]') as HTMLElement;
      const footer = container.querySelector('[data-id="footer"]') as HTMLElement;
      const contentArea = container.querySelector('[data-id="content-area"]') as HTMLElement;
      const items = Array.from(contentArea.children) as HTMLElement[];

      if (!header || !footer || !contentArea) return;
      
      const pageHeight = container.clientHeight;
      const headerHeight = header.offsetHeight;
      const footerHeight = footer.offsetHeight;
      const contentAvailableHeight = pageHeight - headerHeight - footerHeight;
      
      let currentPageItems: PrescriptionItem[] = [];
      const pages: PrescriptionItem[][] = [];
      let currentHeight = 0;

      data.prescription.prescription_items.forEach((item, index) => {
          const itemHeight = items[index]?.offsetHeight || 50; // Use measured height or fallback

          if (currentHeight + itemHeight > contentAvailableHeight && currentPageItems.length > 0) {
              pages.push(currentPageItems);
              currentPageItems = [];
              currentHeight = 0;
          }
          currentPageItems.push(item);
          currentHeight += itemHeight;
      });

      if (currentPageItems.length > 0) {
          pages.push(currentPageItems);
      }

      setPaginatedItems(pages);
      // We are done with measurement, no need to wait for PDF generation
      setLoading(false);

  }, [data]);


  const getFontEmbedCss = async () => {
    try {
      const fontUrl = "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap";
      const cssResponse = await fetch(fontUrl);
      if (!cssResponse.ok) return '';

      const cssText = await cssResponse.text();
      
      const fontFaces = await Promise.all(
        cssText.match(/@font-face\s*{[^}]+}/g)?.map(async (rule) => {
          const urlMatch = rule.match(/url\(([^)]+)\)/);
          if (!urlMatch) return rule;

          const fontUrl = urlMatch[1].replace(/['"]/g, '');
          try {
            const fontResponse = await fetch(fontUrl);
            if (!fontResponse.ok) return rule;

            const fontBuffer = await fontResponse.arrayBuffer();
            const base64Font = btoa(new Uint8Array(fontBuffer).reduce((data, byte) => data + String.fromCharCode(byte), ''));
            const mimeType = fontResponse.headers.get('content-type') || 'font/woff2';

            return rule.replace(urlMatch[0], `url('data:${mimeType};base64,${base64Font}')`);
          } catch(e) {
            console.error(e);
            return rule;
          }
        }) || []
      );
      
      return fontFaces.join('\n');
    } catch (e) {
      console.error("Error fetching or embedding fonts:", e);
      return '';
    }
  };


  const generatePdf = async () => {
      if (!data || paginatedItems.length === 0) return;
      setLoading(true);

      const { prescription } = data;
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'letter'
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      try {
        const fontEmbedCss = await getFontEmbedCss();
        
        for (let i = 0; i < paginatedItems.length; i++) {
          const pageElement = pageRefs.current[i];
          if (pageElement) {
            if (i > 0) {
              doc.addPage();
            }
            const dataUrl = await toPng(pageElement, { 
                cacheBust: true, 
                pixelRatio: 2,
                fontEmbedCss: fontEmbedCss,
            });
            doc.addImage(dataUrl, 'PNG', 0, 0, pageWidth, pageHeight);
          }
        }
        
        doc.save(`receta-${prescription.patient_details.name.replace(/\s/g, '_')}-${prescription.id}.pdf`);

      } catch (err: any) {
         console.error('oops, something went wrong!', err);
         setError('No se pudo generar el PDF. ' + err.message);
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

  return (
    <div className="bg-gray-100 min-h-screen p-4 sm:p-8">
       <div className="max-w-4xl mx-auto mb-4 flex justify-end items-center gap-4 print:hidden">
          <Button onClick={generatePdf} disabled={loading}>
            {loading ? 'Generando...' : <><Printer className="mr-2 h-4 w-4" />Descargar PDF</>}
          </Button>
        </div>

        {/* This is the visible container for the final output */}
        <div id="pdf-container" className="max-w-4xl mx-auto shadow-lg space-y-4">
          {paginatedItems.map((items, index) => (
             <PageComponent 
                key={index}
                ref={el => pageRefs.current[index] = el}
                data={data}
                items={items}
                pageNumber={index + 1}
                totalPages={paginatedItems.length}
             />
          ))}
        </div>
        
        {/* This is the invisible container used for measurement before pagination is finalized */}
        {loading && (
          <div className="absolute top-0 left-0" style={{ zIndex: -1, opacity: 0, pointerEvents: 'none' }}>
              <div ref={measurementRef} style={{ width: '816px', height: '1056px' }}>
                {data && <MeasurementLayout data={data} />}
              </div>
          </div>
        )}
    </div>
  );
}


// A simplified layout for measurement purposes only
function MeasurementLayout({ data }: { data: FullPrescriptionData }) {
    return (
        <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
             <header data-id="header" style={{padding: '3rem'}}>
                 {/* Simplified Header Content */}
                 <div style={{height: '150px'}}>Header Placeholder</div>
             </header>
             <div data-id="content-area" className="space-y-4 px-12">
                 {data.prescription.prescription_items.map((item, index) => (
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
             <footer data-id="footer" className="mt-auto" style={{padding: '3rem'}}>
                 {/* Simplified Footer Content */}
                 <div style={{height: '150px'}}>Footer Placeholder</div>
             </footer>
        </div>
    );
}
