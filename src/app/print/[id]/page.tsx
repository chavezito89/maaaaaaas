
'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Printer } from 'lucide-react';

// Define types for our data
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

export default function PrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = React.useState<FullPrescriptionData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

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

  const fetchImageAsBase64 = async (url: string): Promise<string> => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
  };

  const generatePdf = async () => {
    if (!data) return;
    const { prescription, settings } = data;
    const isHalfPage = settings.page_layout === 'half';

    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'letter' // 612 x 792 pts
    });

    const docWidth = doc.internal.pageSize.getWidth();
    const docHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    
    // --- FRAME ---
    if (settings.frame_url) {
        try {
            const frameBase64 = await fetchImageAsBase64(settings.frame_url);
            // Assuming the frame is a PNG for transparency
            doc.addImage(frameBase64, 'PNG', 0, 0, docWidth, docHeight);
        } catch(e) {
            console.error("Error loading frame image for PDF", e);
        }
    }


    let cursorY = margin;
    
    if (isHalfPage) {
        cursorY = docHeight / 2 + margin / 2;
    }
    
    // --- WATERMARK ---
    const watermarkText = settings.clinic_name || settings.doctor_name || 'MediScript Pro';
    doc.setFontSize(90);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(230, 230, 230); // Very light gray
    doc.text(watermarkText, docWidth / 2, docHeight / 2, {
      align: 'center',
      angle: -45,
      baseline: 'middle',
    });


    // --- HEADER ---
    const headerHeight = 80;
    const headerStartY = isHalfPage ? docHeight / 2 : 0;
    doc.setFillColor(34, 120, 162); // Primary color from theme --primary: #2278A2
    doc.rect(0, headerStartY, docWidth, headerHeight, 'F');
    
    let headerCursorY = headerStartY + 25;

    try {
        if (settings.logo_url) {
            const logoBase64 = await fetchImageAsBase64(settings.logo_url);
            doc.addImage(logoBase64, 'PNG', margin, headerCursorY - 10, 60, 60);
        }
    } catch(e) {
        console.error("Error loading logo for PDF", e);
    }
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(settings.doctor_name || 'Dr. Nombre Apellido', docWidth - margin, headerCursorY, { align: 'right' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const specialtyText = `${settings.specialty || 'Especialidad'} | Céd. Prof. ${settings.professional_id || '0000000'}`;
    doc.text(specialtyText, docWidth - margin, headerCursorY + 18, { align: 'right' });
    const contactText = `${settings.address || 'Dirección del consultorio'}`;
    doc.text(contactText, docWidth - margin, headerCursorY + 31, { align: 'right' });
    const emailText = `Tel: ${settings.phone || ''} | Email: ${settings.email || ''}`;
    doc.text(emailText, docWidth - margin, headerCursorY + 44, { align: 'right' });


    cursorY = (isHalfPage ? docHeight / 2 : 0) + headerHeight + 30;


    // --- PATIENT INFO ---
    doc.setTextColor(100, 116, 139); // Muted-foreground color
    doc.setFontSize(10);
    doc.text('INFORMACIÓN DEL PACIENTE', margin, cursorY);
    cursorY += 5;
    doc.setDrawColor(226, 232, 240); // Border color
    doc.line(margin, cursorY, docWidth - margin, cursorY);
    cursorY += 15;

     autoTable(doc, {
      startY: cursorY,
      body: [
        [
            { content: `Paciente:`, styles: { fontStyle: 'bold', textColor: '#4A5568' } },
            { content: prescription.patient_details.name, styles: { textColor: '#1A202C' } },
            { content: `Fecha:`, styles: { fontStyle: 'bold', textColor: '#4A5568' } },
            { content: format(new Date(prescription.created_at), "d 'de' MMMM 'de' yyyy", { locale: es }), styles: { textColor: '#1A202C' } },
        ],
        [
            { content: `Edad:`, styles: { fontStyle: 'bold', textColor: '#4A5568' } },
            `${prescription.patient_details.age} años`,
            { content: `Folio:`, styles: { fontStyle: 'bold', textColor: '#4A5568' } },
            `RX-${String(prescription.id).padStart(6, '0')}`,
        ],
        [
             { content: `Peso:`, styles: { fontStyle: 'bold', textColor: '#4A5568' } },
            `${prescription.patient_details.weight} kg`,
            { content: `Sexo:`, styles: { fontStyle: 'bold', textColor: '#4A5568' } },
            prescription.patient_details.sex,
        ]
      ],
      theme: 'plain',
      styles: { fontSize: 10, cellPadding: {top: 2, bottom: 2} },
    });

    cursorY = (doc as any).lastAutoTable.finalY + 25;

    // --- MEDICATIONS ---
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(10);
    doc.text('PRESCRIPCIÓN MÉDICA (RX)', margin, cursorY);
    cursorY += 5;
    doc.setDrawColor(226, 232, 240); // Border color
    doc.line(margin, cursorY, docWidth - margin, cursorY);
    cursorY += 20;

    prescription.prescription_items.forEach((item, index) => {
        const med = item.medication_details;
        const cardWidth = docWidth - (margin * 2);
        const cardX = margin;
        
        const medName = `${index + 1}. ${med.name} ${med.commercialName ? `(${med.commercialName})` : ''}`;
        
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42); // Black
        doc.text(medName, cardX + 15, cursorY + 20);

        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        doc.text(med.dosage, cardX + cardWidth - 15, cursorY + 20, { align: 'right' });
        
        let detailsCursorY = cursorY + 40;
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);

        const details = [
            `Vía: ${med.route}`,
            `Frecuencia: ${med.frequency}`,
            `Duración: ${med.duration}`
        ];
        doc.text(details.join('  •  '), cardX + 15, detailsCursorY);

        if (med.indications) {
            detailsCursorY += 15;
            doc.setFont('helvetica', 'bold');
            doc.text('Indicaciones:', cardX + 15, detailsCursorY);
            doc.setFont('helvetica', 'normal');
            const indicationsText = doc.splitTextToSize(med.indications, cardWidth - 30);
            doc.text(indicationsText, cardX + 15, detailsCursorY + 12);
            detailsCursorY += (indicationsText.length * 10) + 10;
        } else {
            detailsCursorY += 25;
        }

        const cardHeight = detailsCursorY - cursorY;
        doc.setDrawColor(226, 232, 240); // light gray border
        doc.setLineWidth(1);
        doc.roundedRect(cardX, cursorY, cardWidth, cardHeight, 8, 8, 'S');

        cursorY += cardHeight + 15;
    });


    // --- SIGNATURE ---
    const signatureY = (isHalfPage ? docHeight : Math.max(cursorY + 40, docHeight - 80)) - 60;
    
    try {
        if (settings.signature_url) {
            const sigBase64 = await fetchImageAsBase64(settings.signature_url);
            doc.addImage(sigBase64, 'PNG', docWidth / 2 - 75, signatureY - 40, 150, 60, undefined, 'FAST');
        }
    } catch(e) {
        console.error("Error loading signature for PDF", e);
    }
    
    const signatureLineY = signatureY + 30;
    doc.setDrawColor(100, 116, 139);
    doc.line(docWidth/2 - 100, signatureLineY, docWidth/2 + 100, signatureLineY);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(settings.doctor_name || 'Firma del Médico', docWidth / 2, signatureLineY + 15, { align: 'center' });


    doc.save(`receta-${prescription.patient_details.name.replace(/\s/g, '_')}-${prescription.id}.pdf`);
  };

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Cargando receta...</div>;
  }

  if (error) {
    return <div className="flex h-screen items-center justify-center text-red-500">Error: {error}</div>;
  }

  if (!data) {
    return <div className="flex h-screen items-center justify-center">No se encontró la receta.</div>;
  }
  
  const { prescription, settings } = data;
  const layout = settings.page_layout || 'full'; // Default to full page
  const isHalfPage = layout === 'half';
  
  const printableAreaStyle: React.CSSProperties = {
    ...(settings.frame_url && {
      backgroundImage: `url(${settings.frame_url})`,
      backgroundSize: '100% 100%',
      backgroundRepeat: 'no-repeat',
    }),
  };

  return (
    <div className="bg-gray-100 min-h-screen p-4 sm:p-8">
       <div className="max-w-4xl mx-auto mb-4 flex justify-end items-center gap-4 print:hidden">
          <p className="text-sm text-muted-foreground">Layout: <span className="font-semibold">{isHalfPage ? 'Media Página' : 'Página Completa'}</span></p>
          <Button onClick={generatePdf} disabled={loading}>
            {loading ? 'Generando...' : <><Printer className="mr-2 h-4 w-4" />Descargar PDF</>}
          </Button>
        </div>
      <div 
        id="printable-area" 
        className={`shadow-lg bg-white max-w-4xl mx-auto print:shadow-none print:m-0`}
      >
        <div 
            style={printableAreaStyle}
            className={`p-8 font-sans ${isHalfPage ? 'h-[5.5in] flex flex-col justify-end' : ''}`}
        >
           <header className="flex justify-between items-start mb-8">
               <div className="text-left w-1/2">
                   {settings.logo_url && (
                   <Image src={settings.logo_url} alt="Logo" width={80} height={80} className="mb-2" />
                   )}
                   <h2 className="font-bold text-lg">{settings.clinic_name || ''}</h2>
               </div>
               <div className="text-right w-1/2">
                   <h1 className="font-bold text-xl">{settings.doctor_name || 'Dr. Nombre Apellido'}</h1>
                   <p className="text-sm text-gray-600">{settings.specialty || 'Especialidad'}</p>
                   <p className="text-sm text-gray-600">Céd. Prof. {settings.professional_id || '0000000'}</p>
                   <p className="text-sm text-gray-600">{settings.address || 'Dirección del consultorio'}</p>
                   <p className="text-sm text-gray-600">Tel: {settings.phone || ''} | Email: {settings.email || ''}</p>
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

           <div className="space-y-4">
               <h3 className="font-bold text-lg mb-2">Rx.</h3>
               {prescription.prescription_items.map((item, index) => (
               <div key={index} className="pl-4 pb-3 border-b border-dashed">
                   <p className="font-semibold text-md">
                   {index + 1}. {item.medication_details.name}
                   {item.medication_details.commercialName && ` (${item.medication_details.commercialName})`}
                   {' - '}
                   {item.medication_details.dosage}
                   </p>
                   <div className="grid grid-cols-3 gap-x-4 text-sm text-gray-600 mt-1 pl-4">
                       <span>Vía: {item.medication_details.route}</span>
                       <span>Frecuencia: {item.medication_details.frequency}</span>
                       <span>Duración: {item.medication_details.duration}</span>
                   </div>
                   {item.medication_details.indications && (
                   <p className="text-sm text-gray-600 mt-1 pl-4">
                       Indicaciones: {item.medication_details.indications}
                   </p>
                   )}
               </div>
               ))}
           </div>

           <footer className="mt-24 text-center">
               {settings.signature_url ? (
               <Image
                   src={settings.signature_url}
                   alt="Firma del Médico"
                   width={200}
                   height={100}
                   className="mx-auto"
               />
               ) : (
                   <div className="h-24"></div>
               )}
               <div className="border-t-2 border-gray-400 w-1/2 mx-auto mt-2 pt-1">
                   <p className="text-sm font-semibold">{settings.doctor_name || 'Firma del Médico'}</p>
               </div>
           </footer>
        </div>
      </div>
    </div>
  );
}
