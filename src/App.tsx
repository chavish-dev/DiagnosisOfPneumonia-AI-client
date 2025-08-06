import './App.css'
import FileDropZone from './components/UploadFile';

function App() {
  const handleFilesSelect = (files: File[]) => {
    console.log('Selected files:', files);
    // כאן תוכל לעבד את הקבצים או לשלוח אותם לשרת
  };

  return (
    <>
         <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            העלאת קבצים
          </h1>
          <p className="text-lg text-gray-600">
            גרור קבצים או לחץ לבחירה
          </p>
        </div>

                 <FileDropZone
           onFilesSelect={handleFilesSelect}
           acceptedTypes={['image/*', '.pdf', '.doc', '.docx']}
           maxFiles={3}
           maxSizeInMB={5}
         />
      </div>
    </div>
    </>
  )
}

export default App
