import { login } from './actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-surface to-surface-container-high p-4 relative overflow-hidden">
      {/* Abstract Modern Background Shapes */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-secondary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob" style={{ animationDelay: '2s' }}></div>
      <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-tertiary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob" style={{ animationDelay: '4s' }}></div>

      <Card className="w-full max-w-md shadow-2xl border-white/20 bg-white/80 backdrop-blur-xl relative z-10 animate-fade-in-up">
        <CardHeader className="space-y-3 text-center pb-8 pt-8">
          <div className="mx-auto w-20 h-20 bg-gradient-to-br from-primary-container to-primary rounded-2xl flex items-center justify-center mb-2 shadow-lg shadow-primary/20 transform hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-white text-4xl">admin_panel_settings</span>
          </div>
          <CardTitle className="text-headline-lg-mobile font-headline-lg-mobile text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary-container">
            LogisHajj Command
          </CardTitle>
          <CardDescription className="text-body-sm font-body-sm text-on-surface-variant">
            Pusat Kendali Ekosistem Haji KBIH Al-Amin
          </CardDescription>
        </CardHeader>
        
        <form action={login}>
          <CardContent className="space-y-5">
            {searchParams.error && (
              <div className="p-4 text-sm bg-error/10 text-error rounded-xl flex items-center gap-3 border border-error/20 animate-fade-in-up">
                <span className="material-symbols-outlined text-[20px]">error</span>
                <span className="font-semibold">{searchParams.error}</span>
              </div>
            )}
            
            <div className="space-y-3">
              <Label htmlFor="email" className="text-label-md font-label-md text-on-surface">Alamat Email</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant text-[20px]">mail</span>
                <Input 
                  id="email" 
                  name="email" 
                  type="email" 
                  placeholder="admin@kbih-alamin.com" 
                  required 
                  className="font-body-sm pl-10 h-12 bg-white/50 focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant/40 rounded-xl transition-all"
                />
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-label-md font-label-md text-on-surface">Kata Sandi</Label>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant text-[20px]">lock</span>
                <Input 
                  id="password" 
                  name="password" 
                  type="password"
                  placeholder="••••••••" 
                  required 
                  className="font-body-sm pl-10 h-12 bg-white/50 focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant/40 rounded-xl transition-all"
                />
              </div>
            </div>
          </CardContent>
          
          <CardFooter className="flex flex-col gap-5 pt-6 pb-8">
            <Button type="submit" className="w-full bg-gradient-to-r from-primary to-primary-container hover:from-primary-container hover:to-primary text-white font-label-md py-6 rounded-xl shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5 active:translate-y-0">
              Masuk ke Dashboard
            </Button>
            <p className="text-xs text-center text-on-surface-variant flex items-center justify-center gap-1">
              <span className="material-symbols-outlined text-[14px]">shield</span>
              Protected by Supabase Auth
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
