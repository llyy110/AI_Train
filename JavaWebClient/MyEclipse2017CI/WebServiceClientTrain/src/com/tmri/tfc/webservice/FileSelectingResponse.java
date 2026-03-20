
package com.tmri.tfc.webservice;

import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;

/**
 * <p>
 * Java class for file_selectingResponse complex type.
 * 
 * <p>
 * The following schema fragment specifies the expected content contained within
 * this class.
 * 
 * <pre>
 * &lt;complexType name="file_selectingResponse">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="file_selectingResult" type="{http://webservice.tfc.tmri.com}stringArray" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "file_selectingResponse", propOrder = { "fileSelectingResult" })
public class FileSelectingResponse {

	@XmlElementRef(name = "file_selectingResult", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<StringArray> fileSelectingResult;

	/**
	 * Gets the value of the fileSelectingResult property.
	 * 
	 * @return possible object is {@link JAXBElement
	 *         }{@code <}{@link StringArray }{@code >}
	 * 
	 */
	public JAXBElement<StringArray> getFileSelectingResult() {
		return fileSelectingResult;
	}

	/**
	 * Sets the value of the fileSelectingResult property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement
	 *            }{@code <}{@link StringArray }{@code >}
	 * 
	 */
	public void setFileSelectingResult(JAXBElement<StringArray> value) {
		this.fileSelectingResult = ((JAXBElement<StringArray>) value);
	}

}
