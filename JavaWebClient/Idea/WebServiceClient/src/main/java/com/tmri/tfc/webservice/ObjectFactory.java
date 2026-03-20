
package com.tmri.tfc.webservice;

import java.math.BigInteger;
import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlElementDecl;
import javax.xml.bind.annotation.XmlRegistry;
import javax.xml.namespace.QName;


/**
 * This object contains factory methods for each 
 * Java content interface and Java element interface 
 * generated in the com.tmri.tfc.webservice package. 
 * <p>An ObjectFactory allows you to programatically 
 * construct new instances of the Java representation 
 * for XML content. The Java representation of XML 
 * content can consist of schema derived interfaces 
 * and classes representing the binding of schema 
 * type definitions, element declarations and model 
 * groups.  Factory methods for each of these are 
 * provided in this class.
 * 
 */
@XmlRegistry
public class ObjectFactory {

    private final static QName _FileSelecting_QNAME = new QName("http://webservice.tfc.tmri.com", "file_selecting");
    private final static QName _Upload_QNAME = new QName("http://webservice.tfc.tmri.com", "upload");
    private final static QName _UploadImageDataset_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadImageDataset");
    private final static QName _GetTrainingProgressResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "get_training_progressResponse");
    private final static QName _Test_QNAME = new QName("http://webservice.tfc.tmri.com", "test");
    private final static QName _UploadResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadResponse");
    private final static QName _UploadMultiFiles_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadMultiFiles");
    private final static QName _UploadMultiFilesResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadMultiFilesResponse");
    private final static QName _StartTrainingResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "start_trainingResponse");
    private final static QName _UploadImageDatasetResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadImageDatasetResponse");
    private final static QName _FileItem_QNAME = new QName("http://webservice.tfc.tmri.com", "FileItem");
    private final static QName _GetTrainingProgress_QNAME = new QName("http://webservice.tfc.tmri.com", "get_training_progress");
    private final static QName _FileSelectingResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "file_selectingResponse");
    private final static QName _StartTraining_QNAME = new QName("http://webservice.tfc.tmri.com", "start_training");
    private final static QName _GetTrainingPhase_QNAME = new QName("http://webservice.tfc.tmri.com", "get_training_phase");
    private final static QName _GetTrainingPhaseResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "get_training_phaseResponse");
    private final static QName _TestResponse_QNAME = new QName("http://webservice.tfc.tmri.com", "testResponse");
    private final static QName _FileItemArray_QNAME = new QName("http://webservice.tfc.tmri.com", "FileItemArray");
    private final static QName _StringArray_QNAME = new QName("http://webservice.tfc.tmri.com", "stringArray");
    private final static QName _StartTrainingFilename_QNAME = new QName("http://webservice.tfc.tmri.com", "filename");
    private final static QName _StartTrainingModelType_QNAME = new QName("http://webservice.tfc.tmri.com", "model_type");
    private final static QName _StartTrainingMaxIter_QNAME = new QName("http://webservice.tfc.tmri.com", "max_iter");
    private final static QName _StartTrainingLearningRate_QNAME = new QName("http://webservice.tfc.tmri.com", "learning_rate");
    private final static QName _StartTrainingHiddenLayerSizes_QNAME = new QName("http://webservice.tfc.tmri.com", "hidden_layer_sizes");
    private final static QName _FileItemFilePath_QNAME = new QName("http://webservice.tfc.tmri.com", "file_path");
    private final static QName _FileItemFileContent_QNAME = new QName("http://webservice.tfc.tmri.com", "file_content");
    private final static QName _StartTrainingResponseStartTrainingResult_QNAME = new QName("http://webservice.tfc.tmri.com", "start_trainingResult");
    private final static QName _TestResponseTestResult_QNAME = new QName("http://webservice.tfc.tmri.com", "testResult");
    private final static QName _FileSelectingResponseFileSelectingResult_QNAME = new QName("http://webservice.tfc.tmri.com", "file_selectingResult");
    private final static QName _UploadMultiFilesResponseUploadMultiFilesResult_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadMultiFilesResult");
    private final static QName _UploadFileContent_QNAME = new QName("http://webservice.tfc.tmri.com", "fileContent");
    private final static QName _TestMsg_QNAME = new QName("http://webservice.tfc.tmri.com", "msg");
    private final static QName _UploadMultiFilesFiles_QNAME = new QName("http://webservice.tfc.tmri.com", "files");
    private final static QName _UploadResponseUploadResult_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadResult");
    private final static QName _GetTrainingPhaseResponseGetTrainingPhaseResult_QNAME = new QName("http://webservice.tfc.tmri.com", "get_training_phaseResult");
    private final static QName _UploadImageDatasetResponseUploadImageDatasetResult_QNAME = new QName("http://webservice.tfc.tmri.com", "uploadImageDatasetResult");
    private final static QName _FileSelectingCurrentPath_QNAME = new QName("http://webservice.tfc.tmri.com", "current_path");
    private final static QName _GetTrainingProgressResponseGetTrainingProgressResult_QNAME = new QName("http://webservice.tfc.tmri.com", "get_training_progressResult");

    /**
     * Create a new ObjectFactory that can be used to create new instances of schema derived classes for package: com.tmri.tfc.webservice
     * 
     */
    public ObjectFactory() {
    }

    /**
     * Create an instance of {@link FileSelecting }
     * 
     */
    public FileSelecting createFileSelecting() {
        return new FileSelecting();
    }

    /**
     * Create an instance of {@link GetTrainingProgressResponse }
     * 
     */
    public GetTrainingProgressResponse createGetTrainingProgressResponse() {
        return new GetTrainingProgressResponse();
    }

    /**
     * Create an instance of {@link Test }
     * 
     */
    public Test createTest() {
        return new Test();
    }

    /**
     * Create an instance of {@link Upload }
     * 
     */
    public Upload createUpload() {
        return new Upload();
    }

    /**
     * Create an instance of {@link UploadImageDataset }
     * 
     */
    public UploadImageDataset createUploadImageDataset() {
        return new UploadImageDataset();
    }

    /**
     * Create an instance of {@link UploadMultiFiles }
     * 
     */
    public UploadMultiFiles createUploadMultiFiles() {
        return new UploadMultiFiles();
    }

    /**
     * Create an instance of {@link UploadResponse }
     * 
     */
    public UploadResponse createUploadResponse() {
        return new UploadResponse();
    }

    /**
     * Create an instance of {@link UploadMultiFilesResponse }
     * 
     */
    public UploadMultiFilesResponse createUploadMultiFilesResponse() {
        return new UploadMultiFilesResponse();
    }

    /**
     * Create an instance of {@link UploadImageDatasetResponse }
     * 
     */
    public UploadImageDatasetResponse createUploadImageDatasetResponse() {
        return new UploadImageDatasetResponse();
    }

    /**
     * Create an instance of {@link StartTrainingResponse }
     * 
     */
    public StartTrainingResponse createStartTrainingResponse() {
        return new StartTrainingResponse();
    }

    /**
     * Create an instance of {@link FileSelectingResponse }
     * 
     */
    public FileSelectingResponse createFileSelectingResponse() {
        return new FileSelectingResponse();
    }

    /**
     * Create an instance of {@link FileItem }
     * 
     */
    public FileItem createFileItem() {
        return new FileItem();
    }

    /**
     * Create an instance of {@link GetTrainingProgress }
     * 
     */
    public GetTrainingProgress createGetTrainingProgress() {
        return new GetTrainingProgress();
    }

    /**
     * Create an instance of {@link StartTraining }
     * 
     */
    public StartTraining createStartTraining() {
        return new StartTraining();
    }

    /**
     * Create an instance of {@link GetTrainingPhase }
     * 
     */
    public GetTrainingPhase createGetTrainingPhase() {
        return new GetTrainingPhase();
    }

    /**
     * Create an instance of {@link GetTrainingPhaseResponse }
     * 
     */
    public GetTrainingPhaseResponse createGetTrainingPhaseResponse() {
        return new GetTrainingPhaseResponse();
    }

    /**
     * Create an instance of {@link TestResponse }
     * 
     */
    public TestResponse createTestResponse() {
        return new TestResponse();
    }

    /**
     * Create an instance of {@link FileItemArray }
     * 
     */
    public FileItemArray createFileItemArray() {
        return new FileItemArray();
    }

    /**
     * Create an instance of {@link StringArray }
     * 
     */
    public StringArray createStringArray() {
        return new StringArray();
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link FileSelecting }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "file_selecting")
    public JAXBElement<FileSelecting> createFileSelecting(FileSelecting value) {
        return new JAXBElement<FileSelecting>(_FileSelecting_QNAME, FileSelecting.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link Upload }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "upload")
    public JAXBElement<Upload> createUpload(Upload value) {
        return new JAXBElement<Upload>(_Upload_QNAME, Upload.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link UploadImageDataset }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadImageDataset")
    public JAXBElement<UploadImageDataset> createUploadImageDataset(UploadImageDataset value) {
        return new JAXBElement<UploadImageDataset>(_UploadImageDataset_QNAME, UploadImageDataset.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link GetTrainingProgressResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "get_training_progressResponse")
    public JAXBElement<GetTrainingProgressResponse> createGetTrainingProgressResponse(GetTrainingProgressResponse value) {
        return new JAXBElement<GetTrainingProgressResponse>(_GetTrainingProgressResponse_QNAME, GetTrainingProgressResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link Test }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "test")
    public JAXBElement<Test> createTest(Test value) {
        return new JAXBElement<Test>(_Test_QNAME, Test.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link UploadResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadResponse")
    public JAXBElement<UploadResponse> createUploadResponse(UploadResponse value) {
        return new JAXBElement<UploadResponse>(_UploadResponse_QNAME, UploadResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link UploadMultiFiles }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadMultiFiles")
    public JAXBElement<UploadMultiFiles> createUploadMultiFiles(UploadMultiFiles value) {
        return new JAXBElement<UploadMultiFiles>(_UploadMultiFiles_QNAME, UploadMultiFiles.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link UploadMultiFilesResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadMultiFilesResponse")
    public JAXBElement<UploadMultiFilesResponse> createUploadMultiFilesResponse(UploadMultiFilesResponse value) {
        return new JAXBElement<UploadMultiFilesResponse>(_UploadMultiFilesResponse_QNAME, UploadMultiFilesResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link StartTrainingResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "start_trainingResponse")
    public JAXBElement<StartTrainingResponse> createStartTrainingResponse(StartTrainingResponse value) {
        return new JAXBElement<StartTrainingResponse>(_StartTrainingResponse_QNAME, StartTrainingResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link UploadImageDatasetResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadImageDatasetResponse")
    public JAXBElement<UploadImageDatasetResponse> createUploadImageDatasetResponse(UploadImageDatasetResponse value) {
        return new JAXBElement<UploadImageDatasetResponse>(_UploadImageDatasetResponse_QNAME, UploadImageDatasetResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link FileItem }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "FileItem")
    public JAXBElement<FileItem> createFileItem(FileItem value) {
        return new JAXBElement<FileItem>(_FileItem_QNAME, FileItem.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link GetTrainingProgress }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "get_training_progress")
    public JAXBElement<GetTrainingProgress> createGetTrainingProgress(GetTrainingProgress value) {
        return new JAXBElement<GetTrainingProgress>(_GetTrainingProgress_QNAME, GetTrainingProgress.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link FileSelectingResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "file_selectingResponse")
    public JAXBElement<FileSelectingResponse> createFileSelectingResponse(FileSelectingResponse value) {
        return new JAXBElement<FileSelectingResponse>(_FileSelectingResponse_QNAME, FileSelectingResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link StartTraining }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "start_training")
    public JAXBElement<StartTraining> createStartTraining(StartTraining value) {
        return new JAXBElement<StartTraining>(_StartTraining_QNAME, StartTraining.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link GetTrainingPhase }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "get_training_phase")
    public JAXBElement<GetTrainingPhase> createGetTrainingPhase(GetTrainingPhase value) {
        return new JAXBElement<GetTrainingPhase>(_GetTrainingPhase_QNAME, GetTrainingPhase.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link GetTrainingPhaseResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "get_training_phaseResponse")
    public JAXBElement<GetTrainingPhaseResponse> createGetTrainingPhaseResponse(GetTrainingPhaseResponse value) {
        return new JAXBElement<GetTrainingPhaseResponse>(_GetTrainingPhaseResponse_QNAME, GetTrainingPhaseResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link TestResponse }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "testResponse")
    public JAXBElement<TestResponse> createTestResponse(TestResponse value) {
        return new JAXBElement<TestResponse>(_TestResponse_QNAME, TestResponse.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link FileItemArray }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "FileItemArray")
    public JAXBElement<FileItemArray> createFileItemArray(FileItemArray value) {
        return new JAXBElement<FileItemArray>(_FileItemArray_QNAME, FileItemArray.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link StringArray }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "stringArray")
    public JAXBElement<StringArray> createStringArray(StringArray value) {
        return new JAXBElement<StringArray>(_StringArray_QNAME, StringArray.class, null, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "filename", scope = StartTraining.class)
    public JAXBElement<String> createStartTrainingFilename(String value) {
        return new JAXBElement<String>(_StartTrainingFilename_QNAME, String.class, StartTraining.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "model_type", scope = StartTraining.class)
    public JAXBElement<String> createStartTrainingModelType(String value) {
        return new JAXBElement<String>(_StartTrainingModelType_QNAME, String.class, StartTraining.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link BigInteger }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "max_iter", scope = StartTraining.class)
    public JAXBElement<BigInteger> createStartTrainingMaxIter(BigInteger value) {
        return new JAXBElement<BigInteger>(_StartTrainingMaxIter_QNAME, BigInteger.class, StartTraining.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link Float }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "learning_rate", scope = StartTraining.class)
    public JAXBElement<Float> createStartTrainingLearningRate(Float value) {
        return new JAXBElement<Float>(_StartTrainingLearningRate_QNAME, Float.class, StartTraining.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link BigInteger }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "hidden_layer_sizes", scope = StartTraining.class)
    public JAXBElement<BigInteger> createStartTrainingHiddenLayerSizes(BigInteger value) {
        return new JAXBElement<BigInteger>(_StartTrainingHiddenLayerSizes_QNAME, BigInteger.class, StartTraining.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "file_path", scope = FileItem.class)
    public JAXBElement<String> createFileItemFilePath(String value) {
        return new JAXBElement<String>(_FileItemFilePath_QNAME, String.class, FileItem.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link byte[]}{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "file_content", scope = FileItem.class)
    public JAXBElement<byte[]> createFileItemFileContent(byte[] value) {
        return new JAXBElement<byte[]>(_FileItemFileContent_QNAME, byte[].class, FileItem.class, ((byte[]) value));
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "start_trainingResult", scope = StartTrainingResponse.class)
    public JAXBElement<String> createStartTrainingResponseStartTrainingResult(String value) {
        return new JAXBElement<String>(_StartTrainingResponseStartTrainingResult_QNAME, String.class, StartTrainingResponse.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link BigInteger }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "testResult", scope = TestResponse.class)
    public JAXBElement<BigInteger> createTestResponseTestResult(BigInteger value) {
        return new JAXBElement<BigInteger>(_TestResponseTestResult_QNAME, BigInteger.class, TestResponse.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link StringArray }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "file_selectingResult", scope = FileSelectingResponse.class)
    public JAXBElement<StringArray> createFileSelectingResponseFileSelectingResult(StringArray value) {
        return new JAXBElement<StringArray>(_FileSelectingResponseFileSelectingResult_QNAME, StringArray.class, FileSelectingResponse.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadMultiFilesResult", scope = UploadMultiFilesResponse.class)
    public JAXBElement<String> createUploadMultiFilesResponseUploadMultiFilesResult(String value) {
        return new JAXBElement<String>(_UploadMultiFilesResponseUploadMultiFilesResult_QNAME, String.class, UploadMultiFilesResponse.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "filename", scope = Upload.class)
    public JAXBElement<String> createUploadFilename(String value) {
        return new JAXBElement<String>(_StartTrainingFilename_QNAME, String.class, Upload.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link byte[]}{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "fileContent", scope = Upload.class)
    public JAXBElement<byte[]> createUploadFileContent(byte[] value) {
        return new JAXBElement<byte[]>(_UploadFileContent_QNAME, byte[].class, Upload.class, ((byte[]) value));
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "msg", scope = Test.class)
    public JAXBElement<String> createTestMsg(String value) {
        return new JAXBElement<String>(_TestMsg_QNAME, String.class, Test.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link FileItemArray }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "files", scope = UploadMultiFiles.class)
    public JAXBElement<FileItemArray> createUploadMultiFilesFiles(FileItemArray value) {
        return new JAXBElement<FileItemArray>(_UploadMultiFilesFiles_QNAME, FileItemArray.class, UploadMultiFiles.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadResult", scope = UploadResponse.class)
    public JAXBElement<String> createUploadResponseUploadResult(String value) {
        return new JAXBElement<String>(_UploadResponseUploadResult_QNAME, String.class, UploadResponse.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "get_training_phaseResult", scope = GetTrainingPhaseResponse.class)
    public JAXBElement<String> createGetTrainingPhaseResponseGetTrainingPhaseResult(String value) {
        return new JAXBElement<String>(_GetTrainingPhaseResponseGetTrainingPhaseResult_QNAME, String.class, GetTrainingPhaseResponse.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "uploadImageDatasetResult", scope = UploadImageDatasetResponse.class)
    public JAXBElement<String> createUploadImageDatasetResponseUploadImageDatasetResult(String value) {
        return new JAXBElement<String>(_UploadImageDatasetResponseUploadImageDatasetResult_QNAME, String.class, UploadImageDatasetResponse.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link FileItemArray }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "files", scope = UploadImageDataset.class)
    public JAXBElement<FileItemArray> createUploadImageDatasetFiles(FileItemArray value) {
        return new JAXBElement<FileItemArray>(_UploadMultiFilesFiles_QNAME, FileItemArray.class, UploadImageDataset.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "current_path", scope = FileSelecting.class)
    public JAXBElement<String> createFileSelectingCurrentPath(String value) {
        return new JAXBElement<String>(_FileSelectingCurrentPath_QNAME, String.class, FileSelecting.class, value);
    }

    /**
     * Create an instance of {@link JAXBElement }{@code <}{@link String }{@code >}}
     * 
     */
    @XmlElementDecl(namespace = "http://webservice.tfc.tmri.com", name = "get_training_progressResult", scope = GetTrainingProgressResponse.class)
    public JAXBElement<String> createGetTrainingProgressResponseGetTrainingProgressResult(String value) {
        return new JAXBElement<String>(_GetTrainingProgressResponseGetTrainingProgressResult_QNAME, String.class, GetTrainingProgressResponse.class, value);
    }

}
