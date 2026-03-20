package com.tmri.tfc.webservice;

import java.math.BigInteger;
import javax.jws.WebMethod;
import javax.jws.WebParam;
import javax.jws.WebResult;
import javax.jws.WebService;
import javax.xml.ws.RequestWrapper;
import javax.xml.ws.ResponseWrapper;
import javax.jws.WebParam;

@javax.jws.WebService(endpointInterface = "com.tmri.tfc.webservice.Application", targetNamespace = "http://webservice.tfc.tmri.com", serviceName = "WebService", portName = "Application")

public class ApplicationImpl {

	public String getTrainingPhase() {
		// TODO Auto-generated method stub
		throw new UnsupportedOperationException("Not implemented yet.");
	}

	public String getTrainingProgress() {
		// TODO Auto-generated method stub
		throw new UnsupportedOperationException("Not implemented yet.");
	}

	public String upload(@WebParam(name = "filename") String filename,
			@WebParam(name = "fileContent") byte[] fileContent) {
		// TODO Auto-generated method stub
		throw new UnsupportedOperationException("Not implemented yet.");
	}

	public String startTraining(@WebParam(name = "modelType") String modelType,
			@WebParam(name = "hiddenLayerSizes") BigInteger hiddenLayerSizes,
			@WebParam(name = "maxIter") BigInteger maxIter, @WebParam(name = "learningRate") Float learningRate,
			@WebParam(name = "filename") String filename) {
		// TODO Auto-generated method stub
		throw new UnsupportedOperationException("Not implemented yet.");
	}

	public StringArray fileSelecting(@WebParam(name = "currentPath") String currentPath) {
		// TODO Auto-generated method stub
		throw new UnsupportedOperationException("Not implemented yet.");
	}

}