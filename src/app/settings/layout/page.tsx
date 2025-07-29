

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Brush, Palette, Text, Image as ImageIcon, Sparkles, LayoutTemplate } from "lucide-react";

export default function LayoutEditorPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center p-4">
        <Card className="w-full max-w-3xl animate-fade-in border-primary/20 shadow-lg">
            <CardHeader className="pb-4">
                <div className="mx-auto bg-primary/10 p-3 rounded-full mb-4">
                    <LayoutTemplate className="h-10 w-10 text-primary" />
                </div>
                <CardTitle className="text-3xl font-bold">Editor de Plantillas de Impresión</CardTitle>
                <CardDescription className="text-lg text-muted-foreground max-w-2xl mx-auto">
                    Próximamente: El poder de crear recetas únicas que reflejen tu identidad profesional.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-8">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-primary mb-8">
                    <div className="flex flex-col items-center gap-2 transition-transform hover:scale-110">
                        <div className="p-4 bg-muted rounded-full">
                            <Brush className="h-8 w-8" />
                        </div>
                        <span className="text-sm font-semibold text-foreground">Marcos</span>
                        <p className="text-xs text-muted-foreground">Página completa o media página</p>
                    </div>
                    <div className="flex flex-col items-center gap-2 transition-transform hover:scale-110">
                        <div className="p-4 bg-muted rounded-full">
                          <Text className="h-8 w-8" />
                        </div>
                         <span className="text-sm font-semibold text-foreground">Tipografía</span>
                         <p className="text-xs text-muted-foreground">Elige tus fuentes y tamaños</p>
                    </div>
                    <div className="flex flex-col items-center gap-2 transition-transform hover:scale-110">
                        <div className="p-4 bg-muted rounded-full">
                           <Palette className="h-8 w-8" />
                        </div>
                         <span className="text-sm font-semibold text-foreground">Colores</span>
                         <p className="text-xs text-muted-foreground">Aplica los colores de tu marca</p>
                    </div>
                    <div className="flex flex-col items-center gap-2 transition-transform hover:scale-110">
                        <div className="p-4 bg-muted rounded-full">
                          <ImageIcon className="h-8 w-8" />
                        </div>
                         <span className="text-sm font-semibold text-foreground">Logos</span>
                          <p className="text-xs text-muted-foreground">Posiciona tu logo donde quieras</p>
                    </div>
                </div>
                <p className="text-muted-foreground max-w-xl mx-auto">
                    Estamos construyendo una herramienta intuitiva de arrastrar y soltar que te permitirá personalizar cada detalle de tus recetas. ¡Muy pronto podrás diferenciar tu práctica con un diseño excepcional!
                </p>
            </CardContent>
            <CardFooter className="bg-muted/50 p-4 rounded-b-lg">
                 <p className="text-xs text-muted-foreground mx-auto flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary/80" />
                    Esta sección está en desarrollo activo.
                </p>
            </CardFooter>
        </Card>
    </div>
  );
}
