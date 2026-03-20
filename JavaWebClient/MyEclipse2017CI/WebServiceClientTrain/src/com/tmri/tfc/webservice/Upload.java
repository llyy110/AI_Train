
package com.tmri.tfc.webservice;

import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;

/**
 * <p>
 * Java class for upload complex type.
 * 
 * <p>
 * The following schema fragment specifies the expected content contained within
 * this class.
 * 
 * <pre>
 * &lt;complexType name="upload">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="filename" type="{http://www.w3.org/2001/XMLSchema}string" minOccurs="0"/>
 *         &lt;element name="fileContent" type="{http://www.w3.org/2001/XMLSchema}base64Binary" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "upload", propOrder = { "filename", "fileContent" })
public class Upload {

	@XmlElementRef(name = "filename", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<String> filename;
	@XmlElementRef(name = "fileContent", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<byte[]> fileContent;

	/**
	 * Gets the value of the filename property.
	 * 
	 * @return possible object is {@link JAXBElement }{@code <}{@link String
	 *         }{@code >}
	 * 
	 */
	public JAXBElement<String> getFilename() {
		return filename;
	}

	/**
	 * Sets the value of the filename property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement }{@code <}{@link String
	 *            }{@code >}
	 * 
	 */
	public void setFilename(JAXBElement<String> value) {
		this.filename = ((JAXBElement<String>) value);
	}

	/**
	 * Gets the value of the fileContent property.
	 * 
	 * @return possible object is {@link JAXBElement
	 *         }{@code <}{@link byte[]}{@code >}
	 * 
	 */
	public JAXBElement<byte[]> getFileContent() {
		return fileContent;
	}

	/**
	 * Sets the value of the fileContent property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement
	 *            }{@code <}{@link byte[]}{@code >}
	 * 
	 */
	public void setFileContent(JAXBElement<byte[]> value) {
		this.fileContent = ((JAXBElement<byte[]>) value);
	}

}
